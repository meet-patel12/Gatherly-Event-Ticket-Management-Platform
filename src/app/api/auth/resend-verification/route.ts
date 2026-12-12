import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { generateSecureToken, hashToken } from "@/lib/auth-service";
import { getRequestAppOrigin } from "@/lib/app-url";
import { sendEmail } from "@/lib/email";
import { escapeHtml } from "@/lib/sanitize";

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (user.isEmailVerified) {
      return NextResponse.json({ message: "Email is already verified" });
    }

    const rawVerificationToken = generateSecureToken(32);
    const hashedVerificationToken = hashToken(rawVerificationToken);

    await db
      .update(users)
      .set({ emailVerificationToken: hashedVerificationToken })
      .where(eq(users.id, user.id));

    const verificationUrl = `${getRequestAppOrigin(req)}/verify-email?token=${rawVerificationToken}`;
    await sendEmail({
      to: user.email,
      subject: "Verify your Gatherly email address",
      html: `<p>Hi ${escapeHtml(user.name)},</p><p>Verify your email: <a href="${escapeHtml(verificationUrl)}">Verify Email</a></p>`,
    });

    return NextResponse.json({
      success: true,
      message: "Verification email has been sent to your registered inbox.",
    });
  } catch (error) {
    console.error("Resend verification error:", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
