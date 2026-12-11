import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { openScopedPayload } from "@/lib/jwt";
import { createAuthSession, hashToken } from "@/lib/auth-service";
import { decryptMfaSecret, verifyTotpCode } from "@/lib/totp";
import { safeCompareSecret } from "@/lib/payments/crypto-utils";
import { checkRateLimit } from "@/lib/rate-limiter";

export async function POST(req: NextRequest) {
  try {
    const cookieStore = await cookies();
    const challengeToken = cookieStore.get("pending_oauth_mfa")?.value;
    const pending = openScopedPayload<{ userId: number }>("oauth-mfa", challengeToken);

    if (!pending?.userId) {
      return NextResponse.json(
        { error: "MFA challenge expired or missing. Please restart sign-in." },
        { status: 401 }
      );
    }

    const rateCheck = checkRateLimit(`mfa-oauth:${pending.userId}`, 8, 300);
    if (!rateCheck.success) {
      return NextResponse.json(
        { error: "Too many verification attempts. Try again later." },
        { status: 429 }
      );
    }

    const { mfaCode, backupCode } = await req.json();
    const user = await db.query.users.findFirst({
      where: eq(users.id, pending.userId),
    });

    if (!user || !user.mfaEnabled || !user.mfaSecret) {
      return NextResponse.json({ error: "Invalid MFA state" }, { status: 400 });
    }

    const plainSecret = decryptMfaSecret(user.mfaSecret);
    if (!plainSecret) {
      return NextResponse.json({ error: "MFA secret unavailable" }, { status: 500 });
    }

    let verified = false;
    if (typeof mfaCode === "string" && mfaCode.trim()) {
      verified = verifyTotpCode(plainSecret, mfaCode.trim(), 1, user.id);
    }

    if (!verified && typeof backupCode === "string" && backupCode.trim() && user.mfaBackupCodes) {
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
          verified = true;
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

    if (!verified) {
      return NextResponse.json(
        { error: "Invalid authenticator code or backup code." },
        { status: 401 }
      );
    }

    cookieStore.delete("pending_oauth_mfa");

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
    console.error("MFA challenge error:", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
