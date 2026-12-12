import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { generateSecureToken, hashToken } from "@/lib/auth-service";
import { getRequestAppOrigin } from "@/lib/app-url";
import { sendEmail } from "@/lib/email";
import { escapeHtml } from "@/lib/sanitize";

export async function POST(req: NextRequest) {
  try {
    const { email } = await req.json();

    if (typeof email !== "string" || !email.trim()) {
      return NextResponse.json({ error: "Email is required" }, { status: 400 });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const user = await db.query.users.findFirst({
      where: eq(users.email, normalizedEmail),
    });

    // Always respond generically without leaking account existence or reset URLs
    if (!user || user.passwordHash === "GUEST_UNREGISTERED") {
      return NextResponse.json({
        success: true,
        message: "If an account exists with this email, a reset link has been dispatched.",
      });
    }

    const rawResetToken = generateSecureToken(32);
    const hashedResetToken = hashToken(rawResetToken);
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour TTL

    await db
      .update(users)
      .set({
        passwordResetToken: hashedResetToken,
        passwordResetExpires: expiresAt,
      })
      .where(eq(users.id, user.id));

    const resetUrl = `${getRequestAppOrigin(req)}/reset-password?token=${rawResetToken}`;
    await sendEmail({
      to: user.email,
      subject: "Reset your Gatherly password",
      html: `<p>Hi ${escapeHtml(user.name)},</p><p>Reset your password within 1 hour: <a href="${escapeHtml(resetUrl)}">Reset Password</a></p>`,
    });

    return NextResponse.json({
      success: true,
      message: "If an account exists with this email, a reset link has been dispatched.",
    });
  } catch (error) {
    console.error("Forgot password error:", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
