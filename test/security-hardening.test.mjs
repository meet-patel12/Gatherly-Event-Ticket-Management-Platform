import test from "node:test";
import assert from "node:assert/strict";
import fs from "fs";
import path from "path";
import crypto from "crypto";
import { execFileSync } from "child_process";

const ROOT = process.cwd();

test("Security Regression: Config, RLS, & Code Hygiene Invariants", () => {
  const nextConfig = fs.readFileSync(path.join(ROOT, "next.config.ts"), "utf8");
  assert.match(nextConfig, /productionBrowserSourceMaps:\s*false/);
  assert.match(nextConfig, /remotePatterns:/);

  const proxyTs = fs.readFileSync(path.join(ROOT, "src/proxy.ts"), "utf8");
  assert.match(proxyTs, /matcher:\s*\["\/api\/:path\*"\]/);
  assert.match(proxyTs, /sec-fetch-site/);
  assert.match(proxyTs, /Access-Control-Allow-Origin/);

  const rlsSql = fs.readFileSync(path.join(ROOT, "drizzle/0001_enable_rls.sql"), "utf8");
  assert.match(rlsSql, /ALTER TABLE bookings ENABLE ROW LEVEL SECURITY/);
  assert.match(rlsSql, /CREATE POLICY bookings_rls_policy ON bookings/);
  assert.match(rlsSql, /ALTER TABLE payments ENABLE ROW LEVEL SECURITY/);

  const loginPage = fs.readFileSync(path.join(ROOT, "src/app/login/page.tsx"), "utf8");
  assert.doesNotMatch(loginPage, /password123/);
  assert.doesNotMatch(loginPage, /organizer@demo\.com/);

  const forgotRoute = fs.readFileSync(path.join(ROOT, "src/app/api/auth/forgot-password/route.ts"), "utf8");
  assert.doesNotMatch(forgotRoute, /resetUrl,/);

  const registerRoute = fs.readFileSync(path.join(ROOT, "src/app/api/auth/register/route.ts"), "utf8");
  assert.doesNotMatch(registerRoute, /verificationToken,/);

  const resendRoute = fs.readFileSync(path.join(ROOT, "src/app/api/auth/resend-verification/route.ts"), "utf8");
  assert.doesNotMatch(resendRoute, /verificationUrl,/);

  const githubCb = fs.readFileSync(path.join(ROOT, "src/app/api/auth/oauth/github/callback/route.ts"), "utf8");
  assert.doesNotMatch(githubCb, /demo_github_auth_code/);
  assert.match(githubCb, /e\.primary && e\.verified/);

  const googleCb = fs.readFileSync(path.join(ROOT, "src/app/api/auth/oauth/google/callback/route.ts"), "utf8");
  assert.doesNotMatch(googleCb, /demo_google_auth_code/);

  const uploadRoute = fs.readFileSync(path.join(ROOT, "src/app/api/upload/route.ts"), "utf8");
  assert.match(uploadRoute, /validateImageUpload/);

  const webhookProviderRoute = fs.readFileSync(
    path.join(ROOT, "src/app/api/payments/webhook/[provider]/route.ts"),
    "utf8"
  );
  assert.doesNotMatch(webhookProviderRoute, /export async function GET/);

  const confirmRoute = fs.readFileSync(path.join(ROOT, "src/app/api/checkout/confirm/route.ts"), "utf8");
  assert.match(confirmRoute, /status:\s*405/);
  assert.match(confirmRoute, /export async function POST/);

  const authStore = fs.readFileSync(path.join(ROOT, "src/store/authStore.ts"), "utf8");
  assert.doesNotMatch(authStore, /persist\(/);
});

test("Security Regression: Runtime Checks on JWT, TOTP, Upload, Sanitizer, Password & Crypto Utils", () => {
  const inlineScript = `
    import assert from "node:assert/strict";
    import crypto from "crypto";
    import { validateImageUpload } from "./src/lib/secure-upload";
    import { verifyTotpCode, generateTotpSecret, generateTotpCode, encryptMfaSecret, decryptMfaSecret } from "./src/lib/totp";
    import { signToken, verifyToken, sealScopedPayload, openScopedPayload } from "./src/lib/jwt";
    import { escapeHtml, sanitizePublicUrl, sanitizeRedirectPath, sanitizeCsvCell } from "./src/lib/sanitize";
    import { validatePasswordStrength } from "./src/lib/password-policy";
    import { safeCompareSecret } from "./src/lib/payments/crypto-utils";

    // 1. Upload rejects spoofed SVG/HTML and mismatched magic bytes
    const htmlBuf = Buffer.from("<script>alert(1)</script>");
    assert.equal(validateImageUpload("evil.html", "text/html", htmlBuf.length, htmlBuf).valid, false);
    assert.equal(validateImageUpload("spoof.png", "image/png", htmlBuf.length, htmlBuf).valid, false);
    const pngBuf = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    const okPng = validateImageUpload("../../avatar.png", "image/png", pngBuf.length, pngBuf);
    assert.equal(okPng.valid, true);
    assert.match(okPng.sanitizedFilename, /^[0-9a-f-]{36}\\.png$/);

    // 2. TOTP rejects multi-byte UTF-8 without RangeError and blocks same-step replay
    const secret = generateTotpSecret();
    assert.equal(verifyTotpCode(secret, "😀😀😀😀😀😀"), false);
    const code = generateTotpCode(secret);
    assert.equal(verifyTotpCode(secret, code, 1, 999), true);
    assert.equal(verifyTotpCode(secret, code, 1, 999), false);

    // 3. MFA secret envelope encryption round-trip
    process.env.JWT_SECRET = crypto.randomBytes(48).toString("base64");
    const enc = encryptMfaSecret(secret);
    assert.ok(enc.startsWith("enc:v1:"));
    assert.equal(decryptMfaSecret(enc), secret);

    // 4. JWT rejects alg tampering / bad secret & scoped payloads detect tampering
    const jwt = signToken({ userId: 42, email: "a@example.com", role: "attendee" });
    assert.equal(verifyToken(jwt)?.userId, 42);
    const parts = jwt.split(".");
    const forgedHdr = Buffer.from(JSON.stringify({ alg: "none", typ: "JWT" })).toString("base64url");
    assert.equal(verifyToken(forgedHdr + "." + parts[1] + "."), null);

    const sealed = sealScopedPayload("mfa-setup", { userId: 7, secret }, 60);
    assert.equal(openScopedPayload("mfa-setup", sealed)?.userId, 7);
    assert.equal(openScopedPayload("other-domain", sealed), null);

    // 5. Sanitizer URL, CSV, HTML & Open Redirect guards
    assert.equal(sanitizePublicUrl("javascript:alert(1)"), null);
    assert.equal(sanitizePublicUrl("//evil.com/x.png"), null);
    assert.equal(sanitizePublicUrl("https://images.unsplash.com/a.jpg"), "https://images.unsplash.com/a.jpg");
    assert.equal(sanitizeRedirectPath("//evil.com"), "/events");
    assert.equal(sanitizeRedirectPath("/bookings?tab=1"), "/bookings?tab=1");
    assert.equal(escapeHtml("<img onerror='x'>"), "&lt;img onerror=&#39;x&#39;&gt;");
    assert.equal(sanitizeCsvCell("=CMD('calc')"), '"\\x27=CMD(\\x27calc\\x27)"'.replace(/\\x27/g, "'"));

    // 6. Password policy & constant-time compare
    assert.equal(validatePasswordStrength("short").valid, false);
    assert.equal(validatePasswordStrength("a".repeat(73)).valid, false);
    assert.equal(validatePasswordStrength("StrongPassphrase!2026").valid, true);
    assert.equal(safeCompareSecret("abc123", "abc123"), true);
    assert.equal(safeCompareSecret("abc123", "abc124"), false);
  `;

  execFileSync(
    process.execPath,
    [path.join(ROOT, "node_modules/tsx/dist/cli.mjs"), "--input-type=module", "-e", inlineScript],
    {
      cwd: ROOT,
      env: { ...process.env, NODE_ENV: "test", JWT_SECRET: crypto.randomBytes(48).toString("base64") },
      stdio: "pipe",
    }
  );
});
