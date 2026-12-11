import { NextResponse, type NextRequest } from "next/server";
import { checkRateLimit, getTrustedClientIp } from "@/lib/rate-limiter";
import { getTrustedAppOrigin } from "@/lib/app-url";

const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

function getAllowedOrigins(): Set<string> {
  const allowed = new Set<string>();
  try {
    allowed.add(getTrustedAppOrigin());
  } catch {
    // Unconfigured production origin handled downstream
  }
  const vercelHosts = [
    process.env.VERCEL_URL,
    process.env.VERCEL_BRANCH_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL,
  ];
  for (const host of vercelHosts) {
    if (!host) continue;
    const normalized = host.startsWith("http") ? host : `https://${host}`;
    try {
      allowed.add(new URL(normalized).origin);
    } catch {
      // Ignore malformed deployment URL
    }
  }
  const extra = process.env.CORS_ALLOWED_ORIGINS;
  if (extra) {
    for (const raw of extra.split(",")) {
      const trimmed = raw.trim();
      if (!trimmed) continue;
      try {
        allowed.add(new URL(trimmed).origin);
      } catch {
        // Ignore malformed origin entries
      }
    }
  }
  return allowed;
}

function isSameRequestOrigin(request: NextRequest, requestOrigin: string): boolean {
  try {
    const originUrl = new URL(requestOrigin);
    if (originUrl.protocol !== "http:" && originUrl.protocol !== "https:") {
      return false;
    }
    const fetchSite = request.headers.get("sec-fetch-site");
    if (fetchSite && fetchSite !== "same-origin") {
      return false;
    }
    const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
    const requestHost = forwardedHost || request.headers.get("host") || request.nextUrl.host;
    if (!requestHost) return false;
    return originUrl.host.toLowerCase() === requestHost.toLowerCase();
  } catch {
    return false;
  }
}

function getBucketConfig(pathname: string): { bucket: string; limit: number; windowSeconds: number } {
  if (pathname.startsWith("/api/payments/webhook") || pathname.startsWith("/api/webhook")) {
    return { bucket: "webhook", limit: 240, windowSeconds: 60 };
  }
  if (pathname.startsWith("/api/auth/")) {
    return { bucket: "auth", limit: 20, windowSeconds: 60 };
  }
  if (pathname.startsWith("/api/upload")) {
    return { bucket: "upload", limit: 15, windowSeconds: 60 };
  }
  if (/^\/api\/events\/\d+\/invite/.test(pathname)) {
    return { bucket: "invite", limit: 10, windowSeconds: 60 };
  }
  if (pathname.startsWith("/api/notifications/reminders/trigger")) {
    return { bucket: "reminders", limit: 10, windowSeconds: 60 };
  }
  if (
    pathname.startsWith("/api/marketing/gift-cards") ||
    pathname.startsWith("/api/coupons/validate")
  ) {
    return { bucket: "promo", limit: 15, windowSeconds: 60 };
  }
  if (pathname.startsWith("/api/ai/")) {
    return { bucket: "ai", limit: 20, windowSeconds: 60 };
  }
  if (pathname.startsWith("/api/tickets/")) {
    return { bucket: "tickets", limit: 30, windowSeconds: 60 };
  }
  if (
    pathname.startsWith("/api/checkout") ||
    pathname.startsWith("/api/payments") ||
    /^\/api\/events\/\d+\/seats\/hold/.test(pathname) ||
    /^\/api\/bookings\/\d+\/(cancel|transfer)/.test(pathname)
  ) {
    return { bucket: "commerce", limit: 30, windowSeconds: 60 };
  }
  return { bucket: "api-general", limit: 120, windowSeconds: 60 };
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const ip = getTrustedClientIp(request);
  const allowedOrigins = getAllowedOrigins();
  const requestOrigin = request.headers.get("origin");
  const isWebhook =
    pathname.startsWith("/api/payments/webhook") || pathname.startsWith("/api/webhook");

  // 1. Strict CORS Preflight Allowlist
  if (request.method === "OPTIONS" && pathname.startsWith("/api/")) {
    if (!requestOrigin || !allowedOrigins.has(requestOrigin)) {
      return new NextResponse(null, { status: 403 });
    }
    return new NextResponse(null, {
      status: 204,
      headers: {
        "Access-Control-Allow-Origin": requestOrigin,
        "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Requested-With",
        "Access-Control-Allow-Credentials": "true",
        "Vary": "Origin",
      },
    });
  }

  // 2. CSRF Defense-in-Depth on State-Changing API Requests (Origin + Sec-Fetch-Site)
  if (pathname.startsWith("/api/") && MUTATING_METHODS.has(request.method) && !isWebhook) {
    const fetchSite = request.headers.get("sec-fetch-site");
    if (fetchSite === "cross-site") {
      return NextResponse.json(
        { error: "Cross-site request blocked by CSRF policy" },
        { status: 403 }
      );
    }
    if (
      requestOrigin &&
      !allowedOrigins.has(requestOrigin) &&
      !isSameRequestOrigin(request, requestOrigin)
    ) {
      return NextResponse.json(
        { error: "Cross-origin state mutation denied" },
        { status: 403 }
      );
    }
  }

  // 3. Sliding-Window Rate Limiting Across Sensitive API Surfaces
  const { bucket, limit, windowSeconds } = getBucketConfig(pathname);
  const rateCheck = checkRateLimit(`${bucket}:${ip}`, limit, windowSeconds);
  if (!rateCheck.success) {
    return NextResponse.json(
      { error: "Too many requests. Please slow down and try again shortly." },
      {
        status: 429,
        headers: {
          "Retry-After": rateCheck.resetSeconds.toString(),
          "X-RateLimit-Limit": rateCheck.limit.toString(),
          "X-RateLimit-Remaining": "0",
        },
      }
    );
  }

  const response = NextResponse.next();

  // 4. Reflect Strict CORS Origin Only When Explicitly Allowlisted
  if (pathname.startsWith("/api/") && requestOrigin && allowedOrigins.has(requestOrigin)) {
    response.headers.set("Access-Control-Allow-Origin", requestOrigin);
    response.headers.set("Access-Control-Allow-Credentials", "true");
    response.headers.set("Vary", "Origin");
  }

  // 5. Security Headers
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("X-XSS-Protection", "1; mode=block");
  response.headers.set("Referrer-Policy", "origin-when-cross-origin");

  return response;
}

export const config = {
  matcher: ["/api/:path*"],
};
