/**
 * Resolve trusted canonical application origin without trusting spoofable Host/Origin headers.
 */
export function getTrustedAppOrigin(): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL || process.env.NEXTAUTH_URL;
  if (configured) {
    try {
      const parsed = new URL(configured);
      if (parsed.protocol === "https:" || parsed.protocol === "http:") {
        return parsed.origin;
      }
    } catch {
      // fall through
    }
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error("NEXT_PUBLIC_APP_URL must be configured with a valid origin in production");
  }
  return "http://localhost:3000";
}

export function isHttpsOrigin(): boolean {
  try {
    return getTrustedAppOrigin().startsWith("https://");
  } catch {
    return false;
  }
}
