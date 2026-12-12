import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { classifyAuthServerError, createAuthSession, hashToken } from "@/lib/auth-service";
import { decryptMfaSecret, verifyTotpCode } from "@/lib/totp";
import { safeCompareSecret } from "@/lib/payments/crypto-utils";
import { checkRateLimit } from "@/lib/rate-limiter";

export async function POST(req: NextRequest) {
  try {
    const { email, password, mfaCode, backupCode } = await req.json();

    if (typeof email !== "string" || typeof password !== "string" || !email || !password) {
      return NextResponse.json({ error: "Missing credentials" }, { status: 400 });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const acctLimit = checkRateLimit(`login-acct:${normalizedEmail}`, 8, 300);
    if (!acctLimit.success) {
      return NextResponse.json(
        { error: "Too many authentication attempts for this account. Please try again later." },
        { status: 429, headers: { "Retry-After": acctLimit.resetSeconds.toString() } }
      );
    }

    const user = await db.query.users.findFirst({
      where: eq(users.email, normalizedEmail),
    });

    if (
      !user ||
      user.passwordHash === "GUEST_UNREGISTERED" ||
      !(await bcrypt.compare(password, user.passwordHash))
    ) {
      return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
    }

    // Check if MFA is enabled for this account
    if (user.mfaEnabled && user.mfaSecret) {
      if (!mfaCode && !backupCode) {
        return NextResponse.json({
          requiresMfa: true,
          email: user.email,
          message: "Please enter your 6-digit Authenticator code or backup code.",
        });
      }

      const plainSecret = decryptMfaSecret(user.mfaSecret);
      if (!plainSecret) {
        return NextResponse.json({ error: "MFA configuration error" }, { status: 500 });
      }

      let mfaVerified = false;

      // 1. Verify TOTP code (constant-time + single-use step replay guard)
      if (typeof mfaCode === "string" && mfaCode.trim()) {
        mfaVerified = verifyTotpCode(plainSecret, mfaCode.trim(), 1, user.id);
      }

      // 2. Or verify Emergency Backup Code (supports hashed SHA-256 storage)
      if (!mfaVerified && typeof backupCode === "string" && backupCode.trim() && user.mfaBackupCodes) {
        try {
          const codes: string[] = JSON.parse(user.mfaBackupCodes);
          const formattedInput = backupCode.trim().toUpperCase();
          const inputHash = hashToken(formattedInput);

          const matchIndex = codes.findIndex((stored) =>
            stored.length === 64
              ? safeCompareSecret(stored, inputHash)
              : safeCompareSecret(stored, formattedInput)
          );

          if (matchIndex !== -1) {
            mfaVerified = true;
            codes.splice(matchIndex, 1);
            await db
              .update(users)
              .set({ mfaBackupCodes: JSON.stringify(codes) })
              .where(eq(users.id, user.id));
          }
        } catch {
          // invalid backup codes json
        }
      }

      if (!mfaVerified) {
        return NextResponse.json(
          { error: "Invalid two-factor authentication code or backup code." },
          { status: 401 }
        );
      }
    }

    await createAuthSession(
      { id: user.id, email: user.email, role: user.role },
      req
    );

    return NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatarUrl: user.avatarUrl,
        isEmailVerified: user.isEmailVerified,
        mfaEnabled: user.mfaEnabled,
      },
    });
  } catch (error) {
    console.error("Login error:", error instanceof Error ? error.message : "Unknown error");
    const { status, message } = classifyAuthServerError(error);
    return NextResponse.json({ error: message }, { status });
  }
}
