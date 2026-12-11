import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { users, refreshTokens, sessions } from "@/db/schema";
import { eq, and, gt } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { hashToken, createAuthSession } from "@/lib/auth-service";
import { validatePasswordStrength } from "@/lib/password-policy";

export async function POST(req: NextRequest) {
  try {
    const { token, password } = await req.json();

    if (typeof token !== "string" || !token.trim()) {
      return NextResponse.json(
        { error: "Token and new password are required" },
        { status: 400 }
      );
    }

    const passwordCheck = validatePasswordStrength(password);
    if (!passwordCheck.valid) {
      return NextResponse.json({ error: passwordCheck.error }, { status: 400 });
    }

    const hashedToken = hashToken(token.trim());

    const user = await db.query.users.findFirst({
      where: and(
        eq(users.passwordResetToken, hashedToken),
        gt(users.passwordResetExpires, new Date())
      ),
    });

    if (!user) {
      return NextResponse.json(
        { error: "Invalid, expired, or already used password reset link." },
        { status: 400 }
      );
    }

    const newPasswordHash = await bcrypt.hash(password, 12);

    await db
      .update(users)
      .set({
        passwordHash: newPasswordHash,
        passwordResetToken: null,
        passwordResetExpires: null,
      })
      .where(eq(users.id, user.id));

    await db
      .update(refreshTokens)
      .set({ revoked: true })
      .where(eq(refreshTokens.userId, user.id));

    await db
      .delete(sessions)
      .where(eq(sessions.userId, user.id));

    // Never issue an authenticated session on password reset if MFA is enabled on the account
    if (user.mfaEnabled) {
      return NextResponse.json({
        success: true,
        requiresLoginWithMfa: true,
        message: "Password has been reset. Please sign in and verify your 2FA code to continue.",
      });
    }

    await createAuthSession(
      { id: user.id, email: user.email, role: user.role },
      req
    );

    return NextResponse.json({
      success: true,
      message: "Password has been successfully reset. You are now logged in.",
    });
  } catch (error) {
    console.error("Reset password error:", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
