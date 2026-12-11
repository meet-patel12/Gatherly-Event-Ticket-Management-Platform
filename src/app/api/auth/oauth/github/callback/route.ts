import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { createAuthSession, generateSecureToken, isSecureCookieEnv } from "@/lib/auth-service";
import { getTrustedAppOrigin } from "@/lib/app-url";
import { sealScopedPayload } from "@/lib/jwt";
import { safeCompareSecret } from "@/lib/payments/crypto-utils";
import { sanitizePublicUrl } from "@/lib/sanitize";

export async function GET(req: NextRequest) {
  const appUrl = getTrustedAppOrigin();

  try {
    const code = req.nextUrl.searchParams.get("code");
    const state = req.nextUrl.searchParams.get("state");
    const cookieStore = await cookies();
    const savedState = cookieStore.get("oauth_state_github")?.value;

    cookieStore.delete("oauth_state_github");

    if (!code || !state || !savedState || !safeCompareSecret(state, savedState)) {
      return NextResponse.redirect(new URL("/login?error=OAuthStateMismatch", appUrl));
    }

    const clientId = process.env.GITHUB_CLIENT_ID;
    const clientSecret = process.env.GITHUB_CLIENT_SECRET;
    if (!clientId || !clientSecret) {
      return NextResponse.redirect(new URL("/login?error=OAuthNotConfigured", appUrl));
    }

    const tokenRes = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        client_id: clientId,
        client_secret: clientSecret,
        code,
        redirect_uri: `${appUrl}/api/auth/oauth/github/callback`,
      }),
    });

    const tokenData = await tokenRes.json();
    if (!tokenRes.ok || !tokenData.access_token) {
      return NextResponse.redirect(new URL("/login?error=GitHubTokenExchangeFailed", appUrl));
    }

    const userRes = await fetch("https://api.github.com/user", {
      headers: {
        Authorization: `Bearer ${tokenData.access_token}`,
        "User-Agent": "Gatherly-App",
      },
    });
    if (!userRes.ok) {
      return NextResponse.redirect(new URL("/login?error=GitHubAuthFailed", appUrl));
    }
    const userData = await userRes.json();

    // Always verify email ownership via GitHub /user/emails rather than trusting unverified profile emails
    const emailsRes = await fetch("https://api.github.com/user/emails", {
      headers: {
        Authorization: `Bearer ${tokenData.access_token}`,
        "User-Agent": "Gatherly-App",
      },
    });
    if (!emailsRes.ok) {
      return NextResponse.redirect(new URL("/login?error=GitHubEmailUnverified", appUrl));
    }

    const emailsData = await emailsRes.json();
    let verifiedEmail: string | null = null;
    if (Array.isArray(emailsData)) {
      const primaryVerified = emailsData.find(
        (e: { primary?: boolean; verified?: boolean; email?: string }) => e.primary && e.verified
      );
      const anyVerified = emailsData.find(
        (e: { verified?: boolean; email?: string }) => e.verified
      );
      verifiedEmail = primaryVerified?.email || anyVerified?.email || null;
    }

    if (!verifiedEmail) {
      return NextResponse.redirect(new URL("/login?error=GitHubEmailUnverified", appUrl));
    }

    const normalizedEmail = verifiedEmail.toLowerCase().trim();
    const safeAvatar = sanitizePublicUrl(userData.avatar_url, false);

    let existingUser = await db.query.users.findFirst({
      where: eq(users.email, normalizedEmail),
    });

    if (!existingUser) {
      const unmatchableSecret = await bcrypt.hash(generateSecureToken(32), 12);
      const [newUser] = await db
        .insert(users)
        .values({
          name: (userData.name || userData.login || "GitHub User").slice(0, 120),
          email: normalizedEmail,
          passwordHash: unmatchableSecret,
          role: "attendee",
          avatarUrl: safeAvatar,
          isEmailVerified: true,
        })
        .returning();
      existingUser = newUser;
    } else if (!existingUser.isEmailVerified || (!existingUser.avatarUrl && safeAvatar)) {
      await db
        .update(users)
        .set({
          isEmailVerified: true,
          avatarUrl: existingUser.avatarUrl || safeAvatar,
        })
        .where(eq(users.id, existingUser.id));
    }

    if (existingUser.mfaEnabled && existingUser.mfaSecret) {
      const challengeToken = sealScopedPayload("oauth-mfa", { userId: existingUser.id }, 300);
      cookieStore.set("pending_oauth_mfa", challengeToken, {
        httpOnly: true,
        secure: isSecureCookieEnv(),
        sameSite: "lax",
        maxAge: 300,
        path: "/",
      });
      return NextResponse.redirect(new URL("/login?mfa=oauth", appUrl));
    }

    await createAuthSession(
      { id: existingUser.id, email: existingUser.email, role: existingUser.role },
      req
    );

    return NextResponse.redirect(new URL("/events", appUrl));
  } catch (error) {
    console.error("GitHub OAuth callback error:", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.redirect(new URL("/login?error=GitHubAuthFailed", appUrl));
  }
}
