import crypto from "crypto";

/**
 * Secure File Upload Validation & Path Traversal Prevention
 */

export interface FileValidationResult {
  valid: boolean;
  sanitizedFilename?: string;
  error?: string;
}

const ALLOWED_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const ALLOWED_EXTENSIONS = new Set(["jpg", "jpeg", "png", "webp"]);
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB

export function validateImageUpload(
  filename: string,
  mimeType: string,
  sizeBytes: number,
  buffer?: Buffer | Uint8Array
): FileValidationResult {
  // 1. File size check
  if (!Number.isFinite(sizeBytes) || sizeBytes <= 0 || sizeBytes > MAX_FILE_SIZE_BYTES) {
    return { valid: false, error: "File size must be between 1 byte and 5MB" };
  }

  // 2. MIME type check
  const normalizedMime = mimeType.toLowerCase();
  if (!ALLOWED_MIME_TYPES.has(normalizedMime)) {
    return { valid: false, error: "Invalid image format. Allowed: JPEG, PNG, WEBP" };
  }

  // 3. Extension check (ignore path segments)
  const baseName = filename.split(/[/\\]/).pop() || "";
  const ext = baseName.includes(".") ? baseName.split(".").pop()?.toLowerCase() || "" : "";
  if (!ALLOWED_EXTENSIONS.has(ext)) {
    return { valid: false, error: "Disallowed file extension" };
  }

  // 4. Magic bytes verification tied strictly to declared extension & MIME
  if (!buffer || buffer.length < 12) {
    return { valid: false, error: "Invalid or truncated image file" };
  }

  const isPng =
    buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47;
  const isJpg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  const isWebp =
    buffer[0] === 0x52 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x46 &&
    buffer[8] === 0x57 &&
    buffer[9] === 0x45 &&
    buffer[10] === 0x42 &&
    buffer[11] === 0x50;

  const signatureMatches =
    (ext === "png" && normalizedMime === "image/png" && isPng) ||
    ((ext === "jpg" || ext === "jpeg") && normalizedMime === "image/jpeg" && isJpg) ||
    (ext === "webp" && normalizedMime === "image/webp" && isWebp);

  if (!signatureMatches) {
    return { valid: false, error: "File header does not match expected image format signature" };
  }

  // 5. Cryptographically random filename unrelated to user-supplied name
  const normalizedExt = ext === "jpeg" ? "jpg" : ext;
  const sanitizedFilename = `${crypto.randomUUID()}.${normalizedExt}`;

  return {
    valid: true,
    sanitizedFilename,
  };
}
