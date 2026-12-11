import crypto from "crypto";
import { cookies } from "next/headers";
import { db } from "@/db";
import { users, refreshTokens, sessions } from "@/db/schema";
import { signToken } from "@/lib/jwt";
import { getTrustedClientIp } from "@/lib/rate-limiter";
import { isHttpsOrigin } from "@/lib/app-url";
import { eq, and, gt } from "drizzle-orm";

export function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export function generateSecureToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString("hex");
}

export function isSecureCookieEnv(): boolean {
  return process.env.NODE_ENV === "production" || isHttpsOrigin();
}

export function parseDeviceInfo(userAgent: string | null): string {
  if (!userAgent) return "Unknown Device";
  let os = "Unknown OS";
  let browser = "Unknown Browser";

  if (/windows/i.test(userAgent)) os = "Windows";
  else if (/macintosh|mac os/i.test(userAgent)) os = "macOS";
  else if (/linux/i.test(userAgent)) os = "Linux";
  else if (/android/i.test(userAgent)) os = "Android";
  else if (/iphone|ipad|ipod/i.test(userAgent)) os = "iOS";

  if (/edg/i.test(userAgent)) browser = "Edge";
  else if (/chrome/i.test(userAgent)) browser = "Chrome";
  else if (/firefox/i.test(userAgent)) browser = "Firefox";
  else if (/safari/i.test(userAgent)) browser = "Safari";

  return `${browser} on ${os}`;
}

export async function createAuthSession(
  user: { id: number; email: string; role: "attendee" | "organizer" | "admin" },
  req?: Request | null
) {
  const userAgent = req?.headers.get("user-agent")?.slice(0, 450) ?? "Unknown";
  const ipAddress = getTrustedClientIp(req);
  const deviceInfo = parseDeviceInfo(userAgent);

  // 1. Short-lived Access Token (JWT)
  const accessToken = signToken({
    userId: user.id,
    email: user.email,
    role: user.role,
  });

  // 2. Refresh Token
  const rawRefreshToken = generateSecureToken(40);
  const refreshTokenHash = hashToken(rawRefreshToken);
  const refreshTokenExpiry = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

  await db.insert(refreshTokens).values({
    userId: user.id,
    tokenHash: refreshTokenHash,
    expiresAt: refreshTokenExpiry,
    userAgent,
    ipAddress,
  });

  // 3. Active Session
  const sessionToken = generateSecureToken(32);
  const sessionExpiry = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 days

  await db.insert(sessions).values({
    userId: user.id,
    sessionToken,
    deviceInfo,
    ipAddress,
    lastActive: new Date(),
    expiresAt: sessionExpiry,
  });

  // 4. Set HttpOnly / Secure / SameSite Cookies
  const cookieStore = await cookies();
  const secureFlag = isSecureCookieEnv();

  cookieStore.set("token", accessToken, {
    httpOnly: true,
    secure: secureFlag,
    sameSite: "lax",
    maxAge: 60 * 60, // 1 hour
    path: "/",
  });

  cookieStore.set("refreshToken", rawRefreshToken, {
    httpOnly: true,
    secure: secureFlag,
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 7, // 7 days
    path: "/",
  });

  cookieStore.set("sessionId", sessionToken, {
    httpOnly: true,
    secure: secureFlag,
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 30, // 30 days
    path: "/",
  });

  return { accessToken, refreshToken: rawRefreshToken, sessionToken };
}

export async function rotateRefreshToken(
  rawRefreshToken: string,
  req?: Request | null
) {
  const oldHash = hashToken(rawRefreshToken);

  const existingToken = await db.query.refreshTokens.findFirst({
    where: and(
      eq(refreshTokens.tokenHash, oldHash),
      eq(refreshTokens.revoked, false),
      gt(refreshTokens.expiresAt, new Date())
    ),
  });

  if (!existingToken) {
    return null;
  }

  const user = await db.query.users.findFirst({
    where: eq(users.id, existingToken.userId),
  });

  if (!user) return null;

  // Attempt cookie/session issuance before marking prior token revoked so read-only contexts don't strand tokens
  const created = await createAuthSession(
    { id: user.id, email: user.email, role: user.role },
    req
  );

  await db
    .update(refreshTokens)
    .set({ revoked: true })
    .where(eq(refreshTokens.id, existingToken.id));

  return created;
}

export async function clearAuthCookies() {
  const cookieStore = await cookies();
  cookieStore.delete("token");
  cookieStore.delete("refreshToken");
  cookieStore.delete("sessionId");
  cookieStore.delete("pending_mfa_setup");
  cookieStore.delete("pending_oauth_mfa");
}
