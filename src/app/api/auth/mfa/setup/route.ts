import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { requireAuth } from "@/lib/auth";
import { generateTotpSecret, generateTotpUri, generateBackupCodes } from "@/lib/totp";
import { sealScopedPayload } from "@/lib/jwt";
import { isSecureCookieEnv } from "@/lib/auth-service";
import QRCode from "qrcode";

export async function POST() {
  try {
    const user = await requireAuth();
    if (user.mfaEnabled) {
      return NextResponse.json(
        { error: "Two-factor authentication is already active. Disable it before re-enrolling." },
        { status: 409 }
      );
    }

    const secret = generateTotpSecret();
    const uri = generateTotpUri(user.email, secret, "Gatherly");
    const qrCodeDataUrl = await QRCode.toDataURL(uri, {
      errorCorrectionLevel: "M",
      margin: 2,
      width: 256,
      color: {
        dark: "#0F172A",
        light: "#FFFFFF",
      },
    });

    const backupCodes = generateBackupCodes(8);

    // Bind generated secret and backup codes cryptographically to user session cookie
    const pendingToken = sealScopedPayload(
      "mfa-setup",
      { userId: user.id, secret, backupCodes },
      600
    );

    const cookieStore = await cookies();
    cookieStore.set("pending_mfa_setup", pendingToken, {
      httpOnly: true,
      secure: isSecureCookieEnv(),
      sameSite: "lax",
      maxAge: 600,
      path: "/",
    });

    return NextResponse.json({
      secret,
      uri,
      qrCodeDataUrl,
      backupCodes,
    });
  } catch (error) {
    console.error("MFA setup error:", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "Unauthorized or failed setup" }, { status: 401 });
  }
}
