import crypto from "crypto";
import { sealScopedPayload, openScopedPayload } from "./jwt";

// Base32 character set (RFC 4648)
const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

// Track recently consumed (userId -> lastAcceptedStep) to stop single-window TOTP replay
const usedTotpSteps = new Map<number, number>();

export function base32Decode(base32: string): Buffer {
  const clean = base32.toUpperCase().replace(/=+$/, "").replace(/\s+/g, "");
  let bits = 0;
  let value = 0;
  const bytes: number[] = [];

  for (let i = 0; i < clean.length; i++) {
    const idx = BASE32_ALPHABET.indexOf(clean[i]);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;

    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }

  return Buffer.from(bytes);
}

export function base32Encode(buffer: Buffer): string {
  let bits = 0;
  let value = 0;
  let output = "";

  for (let i = 0; i < buffer.length; i++) {
    value = (value << 8) | buffer[i];
    bits += 8;

    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }

  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }

  return output;
}

export function generateTotpSecret(): string {
  const bytes = crypto.randomBytes(20);
  return base32Encode(bytes);
}

export function generateTotpCode(secretBase32: string, step?: number): string {
  const counter = step ?? Math.floor(Date.now() / 1000 / 30);
  const key = base32Decode(secretBase32);

  const counterBuf = Buffer.alloc(8);
  counterBuf.writeBigUInt64BE(BigInt(counter), 0);

  const hmac = crypto.createHmac("sha1", key);
  hmac.update(counterBuf);
  const digest = hmac.digest();

  const offset = digest[digest.length - 1] & 0x0f;
  const binary =
    ((digest[offset] & 0x7f) << 24) |
    ((digest[offset + 1] & 0xff) << 16) |
    ((digest[offset + 2] & 0xff) << 8) |
    (digest[offset + 3] & 0xff);

  const otp = binary % 1000000;
  return otp.toString().padStart(6, "0");
}

/**
 * Constant-time 6-digit TOTP check hardened against multi-byte UTF-8 length mismatches.
 * Optionally enforces single-use counter progression when userId is provided.
 */
export function verifyTotpCode(
  secretBase32: string,
  code: string,
  window = 1,
  userId?: number
): boolean {
  if (typeof code !== "string" || !/^\d{6}$/.test(code)) return false;
  const currentStep = Math.floor(Date.now() / 1000 / 30);
  const codeBuf = Buffer.from(code, "utf8");

  for (let i = -window; i <= window; i++) {
    const candidateStep = currentStep + i;
    const generated = generateTotpCode(secretBase32, candidateStep);
    const genBuf = Buffer.from(generated, "utf8");
    if (genBuf.length === codeBuf.length && crypto.timingSafeEqual(genBuf, codeBuf)) {
      if (userId !== undefined) {
        const lastStep = usedTotpSteps.get(userId);
        if (lastStep !== undefined && candidateStep <= lastStep) {
          return false;
        }
        usedTotpSteps.set(userId, candidateStep);
      }
      return true;
    }
  }

  return false;
}

/**
 * Encrypt / decrypt MFA TOTP seed at rest in PostgreSQL using AES-256-GCM.
 */
export function encryptMfaSecret(secretBase32: string): string {
  return `enc:v1:${sealScopedPayload("mfa-seed", { secret: secretBase32 }, 60 * 60 * 24 * 365 * 20)}`;
}

export function decryptMfaSecret(storedValue: string): string | null {
  if (!storedValue) return null;
  if (storedValue.startsWith("enc:v1:")) {
    const opened = openScopedPayload<{ secret: string }>(
      "mfa-seed",
      storedValue.slice("enc:v1:".length)
    );
    return opened?.secret ?? null;
  }
  return storedValue;
}

export function generateTotpUri(
  email: string,
  secretBase32: string,
  issuer = "Gatherly"
): string {
  const encodedIssuer = encodeURIComponent(issuer);
  const encodedEmail = encodeURIComponent(email);
  return `otpauth://totp/${encodedIssuer}:${encodedEmail}?secret=${secretBase32}&issuer=${encodedIssuer}&algorithm=SHA1&digits=6&period=30`;
}

export function generateBackupCodes(count = 8): string[] {
  const codes: string[] = [];
  for (let i = 0; i < count; i++) {
    const p1 = crypto.randomBytes(2).toString("hex").toUpperCase();
    const p2 = crypto.randomBytes(2).toString("hex").toUpperCase();
    codes.push(`${p1}-${p2}`);
  }
  return codes;
}
