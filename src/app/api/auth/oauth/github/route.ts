import { NextResponse } from "next/server";
import { generateSecureToken, isSecureCookieEnv } from "@/lib/auth-service";
import { getTrustedAppOrigin } from "@/lib/app-url";
import { cookies } from "next/headers";

export async function GET() {
  const clientId = process.env.GITHUB_CLIENT_ID;
  const clientSecret = process.env.GITHUB_CLIENT_SECRET;
  const appUrl = getTrustedAppOrigin();

  if (!clientId || !clientSecret) {
    return NextResponse.redirect(new URL("/login?error=OAuthNotConfigured", appUrl));
  }

  const state = generateSecureToken(24);
  const cookieStore = await cookies();
  cookieStore.set("oauth_state_github", state, {
    httpOnly: true,
    secure: isSecureCookieEnv(),
    sameSite: "lax",
    maxAge: 600,
    path: "/",
  });

  const redirectUri = `${appUrl}/api/auth/oauth/github/callback`;
  const githubUrl = new URL("https://github.com/login/oauth/authorize");
  githubUrl.searchParams.set("client_id", clientId);
  githubUrl.searchParams.set("redirect_uri", redirectUri);
  githubUrl.searchParams.set("scope", "user:email read:user");
  githubUrl.searchParams.set("state", state);

  return NextResponse.redirect(githubUrl.toString());
}
