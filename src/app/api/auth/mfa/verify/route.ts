import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { requireAuth } from "@/lib/auth";
import { encryptMfaSecret, verifyTotpCode } from "@/lib/totp";
import { openScopedPayload } from "@/lib/jwt";
import { hashToken } from "@/lib/auth-service";
import { checkRateLimit } from "@/lib/rate-limiter";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth();
    if (user.mfaEnabled) {
      return NextResponse.json(
        { error: "Two-factor authentication is already enabled." },
        { status: 409 }
      );
    }

    const rateCheck = checkRateLimit(`mfa-verify:${user.id}`, 8, 300);
    if (!rateCheck.success) {
      return NextResponse.json(
        { error: "Too many verification attempts. Please restart 2FA setup later." },
        { status: 429 }
      );
    }

    const body = await req.json();
    const code = typeof body.code === "string" ? body.code.trim() : "";
    if (!code) {
      return NextResponse.json(
        { error: "6-digit verification code is required" },
        { status: 400 }
      );
    }

    const cookieStore = await cookies();
    const pendingToken = cookieStore.get("pending_mfa_setup")?.value;
    const pending = openScopedPayload<{
      userId: number;
      secret: string;
      backupCodes: string[];
    }>("mfa-setup", pendingToken);

    if (!pending || pending.userId !== user.id || !pending.secret) {
      return NextResponse.json(
        { error: "MFA setup session expired or invalid. Please restart setup." },
        { status: 400 }
      );
    }

    const isValid = verifyTotpCode(pending.secret, code, 1, user.id);
    if (!isValid) {
      return NextResponse.json(
        { error: "Invalid 6-digit code. Please verify the code in your Authenticator app and try again." },
        { status: 400 }
      );
    }

    const encryptedSecret = encryptMfaSecret(pending.secret);
    const hashedBackupCodes = Array.isArray(pending.backupCodes)
      ? pending.backupCodes.map((c) => hashToken(c.trim().toUpperCase()))
      : [];

    await db
      .update(users)
      .set({
        mfaSecret: encryptedSecret,
        mfaEnabled: true,
        mfaBackupCodes: JSON.stringify(hashedBackupCodes),
      })
      .where(eq(users.id, user.id));

    cookieStore.delete("pending_mfa_setup");

    return NextResponse.json({
      success: true,
      message: "Two-factor authentication has been successfully activated on your account.",
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed";
    console.error("MFA verify error:", message);
    const status = message === "Unauthorized" ? 401 : 500;
    return NextResponse.json({ error: status === 401 ? "Unauthorized" : "Verification failed" }, { status });
  }
}
