/**
 * Resolve trusted canonical application origin without trusting arbitrary spoofable Host/Origin headers.
 */

type RequestLike = {
  headers: { get(name: string): string | null };
  nextUrl?: { protocol?: string };
};

function parseValidOrigin(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const normalized = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(normalized);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.origin;
    }
  } catch {
    // Ignore malformed origin
  }
  return null;
}

export function getConfiguredAppOrigins(): Set<string> {
  const origins = new Set<string>();
  const direct = [
    process.env.NEXT_PUBLIC_APP_URL,
    process.env.NEXTAUTH_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL,
    process.env.VERCEL_BRANCH_URL,
    process.env.VERCEL_URL,
  ];
  for (const raw of direct) {
    const origin = parseValidOrigin(raw);
    if (origin) origins.add(origin);
  }
  const extra = process.env.CORS_ALLOWED_ORIGINS;
  if (extra) {
    for (const raw of extra.split(",")) {
      const origin = parseValidOrigin(raw);
      if (origin) origins.add(origin);
    }
  }
  return origins;
}

function isLocalOrLanHostname(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (host === "localhost" || host === "127.0.0.1" || host === "::1") return true;
  if (host.endsWith(".local")) return true;
  if (/^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(host)) return true;
  if (/^192\.168\.\d{1,3}\.\d{1,3}$/.test(host)) return true;
  if (/^172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}$/.test(host)) return true;
  if (
    host.endsWith(".ngrok-free.app") ||
    host.endsWith(".ngrok-free.dev") ||
    host.endsWith(".ngrok.io") ||
    host.endsWith(".trycloudflare.com") ||
    host.endsWith(".devtunnels.ms")
  ) {
    return true;
  }
  return false;
}

export function getTrustedAppOrigin(): string {
  const candidates = [
    process.env.NEXT_PUBLIC_APP_URL,
    process.env.NEXTAUTH_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL,
    process.env.VERCEL_BRANCH_URL,
    process.env.VERCEL_URL,
  ];
  for (const raw of candidates) {
    const origin = parseValidOrigin(raw);
    if (origin) return origin;
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error("NEXT_PUBLIC_APP_URL must be configured with a valid origin in production");
  }
  return "http://localhost:3000";
}

/**
 * Safely resolve the origin for the incoming request (e.g., mobile LAN access, tunnels,
 * or Vercel preview URLs) without trusting arbitrary external Host/Origin headers.
 */
export function getRequestAppOrigin(req?: RequestLike | null): string {
  if (!req) return getTrustedAppOrigin();

  const allowedOrigins = getConfiguredAppOrigins();
  const fetchSite = req.headers.get("sec-fetch-site");
  const originHeader = req.headers.get("origin");
  const forwardedHost = req.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  const hostHeader = forwardedHost || req.headers.get("host");

  if (originHeader && fetchSite !== "cross-site") {
    try {
      const originUrl = new URL(originHeader);
      if (originUrl.protocol === "http:" || originUrl.protocol === "https:") {
        if (allowedOrigins.has(originUrl.origin)) {
          return originUrl.origin;
        }
        const hostMatches = !hostHeader || originUrl.host.toLowerCase() === hostHeader.toLowerCase();
        if (hostMatches) {
          if (process.env.VERCEL === "1" && originUrl.hostname.endsWith(".vercel.app")) {
            return originUrl.origin;
          }
          if (process.env.NODE_ENV !== "production" && isLocalOrLanHostname(originUrl.hostname)) {
            return originUrl.origin;
          }
        }
      }
    } catch {
      // Fall through to host inspection
    }
  }

  if (hostHeader) {
    const protoHeader = req.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
    const rawProto = protoHeader || req.nextUrl?.protocol?.replace(":", "");
    const proto =
      rawProto === "http" || rawProto === "https"
        ? rawProto
        : isLocalOrLanHostname(hostHeader.split(":")[0] || "")
          ? "http"
          : "https";

    try {
      const candidate = new URL(`${proto}://${hostHeader}`);
      if (allowedOrigins.has(candidate.origin)) {
        return candidate.origin;
      }
      if (process.env.VERCEL === "1" && candidate.hostname.endsWith(".vercel.app")) {
        return candidate.origin;
      }
      if (process.env.NODE_ENV !== "production" && isLocalOrLanHostname(candidate.hostname)) {
        return candidate.origin;
      }
    } catch {
      // Fall through to canonical origin
    }
  }

  return getTrustedAppOrigin();
}

export function isHttpsOrigin(): boolean {
  try {
    return getTrustedAppOrigin().startsWith("https://");
  } catch {
    return false;
  }
}
