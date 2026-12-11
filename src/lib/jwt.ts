import crypto from "crypto";
import jwt from "jsonwebtoken";

export type TokenPayload = {
  userId: number;
  email: string;
  role: "attendee" | "organizer" | "admin";
};

const WEAK_SECRET_PATTERNS = [
  "your_jwt_secret_key_here",
  "super_secret",
  "changeme",
  "secret_key",
  "default",
  "test_secret",
];

/**
 * Lazily validate JWT_SECRET so build-time module evaluation does not fail,
 * while runtime token signing/verification always refuses empty or weak keys.
 */
export function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret || Buffer.byteLength(secret, "utf8") < 32) {
    throw new Error("JWT_SECRET must be set and at least 32 bytes long");
  }
  const lower = secret.toLowerCase();
  if (
    process.env.NODE_ENV === "production" &&
    WEAK_SECRET_PATTERNS.some((p) => lower.includes(p))
  ) {
    throw new Error("JWT_SECRET contains an insecure default or placeholder value");
  }
  return secret;
}

export function signToken(payload: TokenPayload) {
  return jwt.sign(payload, getJwtSecret(), {
    algorithm: "HS256",
    expiresIn: "1h",
  });
}

export function verifyToken(token: string): TokenPayload | null {
  try {
    return jwt.verify(token, getJwtSecret(), {
      algorithms: ["HS256"],
    }) as TokenPayload;
  } catch {
    return null;
  }
}

function getEnvelopeKey(domain: string): Buffer {
  return crypto.createHash("sha256").update(`${domain}:${getJwtSecret()}`).digest();
}

/**
 * Seal JSON state into an authenticated, confidential AES-256-GCM token
 * for server-bound short-lived flows (e.g., pending MFA enrollment/challenge).
 */
export function sealScopedPayload<T extends Record<string, unknown>>(
  domain: string,
  payload: T,
  ttlSeconds: number
): string {
  const key = getEnvelopeKey(domain);
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const envelope = JSON.stringify({
    ...payload,
    exp: Date.now() + ttlSeconds * 1000,
  });
  const encrypted = Buffer.concat([cipher.update(envelope, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("base64url")}.${tag.toString("base64url")}.${encrypted.toString("base64url")}`;
}

export function openScopedPayload<T extends Record<string, unknown>>(
  domain: string,
  token: string | undefined | null
): T | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  try {
    const key = getEnvelopeKey(domain);
    const iv = Buffer.from(parts[0], "base64url");
    const tag = Buffer.from(parts[1], "base64url");
    const ciphertext = Buffer.from(parts[2], "base64url");
    const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAuthTag(tag);
    const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString("utf8");
    const parsed = JSON.parse(decrypted) as T & { exp?: number };
    if (!parsed.exp || Date.now() > parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}
