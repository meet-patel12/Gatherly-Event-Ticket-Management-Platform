import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";
import {
  classifyAuthServerError,
  createAuthSession,
  generateSecureToken,
  hashToken,
} from "@/lib/auth-service";
import { getJwtSecret } from "@/lib/jwt";
import { validatePasswordStrength } from "@/lib/password-policy";
import { getRequestAppOrigin } from "@/lib/app-url";
import { sendEmail } from "@/lib/email";
import { escapeHtml } from "@/lib/sanitize";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, email, password, role = "attendee" } = body;

    if (typeof name !== "string" || typeof email !== "string" || !name.trim() || !email.trim()) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const passwordCheck = validatePasswordStrength(password);
    if (!passwordCheck.valid) {
      return NextResponse.json({ error: passwordCheck.error }, { status: 400 });
    }

    const normalizedEmail = email.toLowerCase().trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return NextResponse.json({ error: "Invalid email address" }, { status: 400 });
    }

    // Validate JWT configuration before creating a new user record
    getJwtSecret();

    const existing = await db.query.users.findFirst({
      where: eq(users.email, normalizedEmail),
    });

    if (existing) {
      return NextResponse.json({ error: "Email already registered" }, { status: 409 });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const safeRole = role === "organizer" ? "organizer" : "attendee";
    const rawVerificationToken = generateSecureToken(32);
    const hashedVerificationToken = hashToken(rawVerificationToken);

    const [user] = await db
      .insert(users)
      .values({
        name: name.trim().slice(0, 120),
        email: normalizedEmail,
        passwordHash,
        role: safeRole,
        isEmailVerified: false,
        emailVerificationToken: hashedVerificationToken,
      })
      .returning();

    try {
      await createAuthSession(
        { id: user.id, email: user.email, role: user.role },
        req
      );
    } catch (sessionError) {
      // Roll back orphaned user record if session issuance fails
      await db.delete(users).where(eq(users.id, user.id)).catch(() => {});
      throw sessionError;
    }

    if (process.env.SMTP_HOST) {
      try {
        const verificationUrl = `${getRequestAppOrigin(req)}/verify-email?token=${rawVerificationToken}`;
        await sendEmail({
          to: user.email,
          subject: "Verify your Gatherly email address",
          html: `<p>Hi ${escapeHtml(user.name)},</p><p>Confirm your email address by visiting: <a href="${escapeHtml(verificationUrl)}">Verify Email</a></p>`,
        });
      } catch {
        // Never fail account registration if outbound email dispatch/URL fails
      }
    }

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
      message: "Account created. Please check your inbox to verify your email.",
    });
  } catch (error) {
    console.error("Register error:", error instanceof Error ? error.message : "Unknown error");
    const { status, message } = classifyAuthServerError(error);
    return NextResponse.json({ error: message }, { status });
  }
}
