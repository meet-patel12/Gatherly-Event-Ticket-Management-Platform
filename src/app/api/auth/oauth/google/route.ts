import { NextResponse } from "next/server";
import { generateSecureToken, isSecureCookieEnv } from "@/lib/auth-service";
import { getTrustedAppOrigin } from "@/lib/app-url";
import { cookies } from "next/headers";

export async function GET() {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const appUrl = getTrustedAppOrigin();

  if (!clientId || !clientSecret) {
    return NextResponse.redirect(new URL("/login?error=OAuthNotConfigured", appUrl));
  }

  const state = generateSecureToken(24);
  const cookieStore = await cookies();
  cookieStore.set("oauth_state_google", state, {
    httpOnly: true,
    secure: isSecureCookieEnv(),
    sameSite: "lax",
    maxAge: 600,
    path: "/",
  });

  const redirectUri = `${appUrl}/api/auth/oauth/google/callback`;
  const googleUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  googleUrl.searchParams.set("client_id", clientId);
  googleUrl.searchParams.set("redirect_uri", redirectUri);
  googleUrl.searchParams.set("response_type", "code");
  googleUrl.searchParams.set("scope", "openid email profile");
  googleUrl.searchParams.set("state", state);
  googleUrl.searchParams.set("access_type", "offline");
  googleUrl.searchParams.set("prompt", "select_account");

  return NextResponse.redirect(googleUrl.toString());
}
