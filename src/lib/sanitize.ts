/**
 * Input Sanitization, Output Escaping & URL Validation Utilities
 */

export function sanitizeText(input: unknown): string {
  if (typeof input !== "string") {
    return "";
  }

  return input
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "") // Remove script tags
    .replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, "") // Remove iframes
    .replace(/javascript:[^"']*/gi, "") // Remove javascript pseudo-protocol
    .replace(/on\w+\s*=\s*["'][^"']*["']/gi, "") // Remove inline event handlers (onload, onerror, etc.)
    .replace(/[<>]/g, (char) => (char === "<" ? "&lt;" : "&gt;")) // Encode angle brackets
    .trim();
}

export function sanitizeEmail(email: unknown): string {
  if (typeof email !== "string") return "";
  return email.trim().toLowerCase().replace(/[^\w.@+-]/g, "");
}

export function sanitizeAlphanumeric(input: unknown): string {
  if (typeof input !== "string") return "";
  return input.replace(/[^a-zA-Z0-9_-]/g, "").trim();
}

/**
 * Encode characters for safe HTML body interpolation (emails, templates).
 */
export function escapeHtml(input: unknown): string {
  if (typeof input !== "string") return "";
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Validate image/link URLs to allow only safe local paths (/uploads/..., /placeholder...)
 * or explicit HTTPS URLs, blocking javascript:, data:, and protocol-relative bypasses.
 */
export function sanitizePublicUrl(input: unknown, allowRelativePaths = true): string | null {
  if (typeof input !== "string") return null;
  const trimmed = input.trim();
  if (!trimmed || trimmed.length > 500) return null;

  if (allowRelativePaths && /^\/(?!\/)[a-zA-Z0-9/._-]+$/.test(trimmed)) {
    if (trimmed.includes("..")) return null;
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || (process.env.NODE_ENV !== "production" && parsed.protocol === "http:")) {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * Ensure redirect query targets stay within the same site (prevent open redirects).
 */
export function sanitizeRedirectPath(input: unknown, fallback = "/events"): string {
  if (typeof input !== "string") return fallback;
  const trimmed = input.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.includes("\\")) {
    return fallback;
  }
  return trimmed;
}

/**
 * Neutralize spreadsheet formula triggers and RFC-4180 quote CSV cells.
 */
export function sanitizeCsvCell(value: unknown): string {
  const str = String(value ?? "");
  const neutralized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${neutralized.replace(/"/g, '""')}"`;
}
