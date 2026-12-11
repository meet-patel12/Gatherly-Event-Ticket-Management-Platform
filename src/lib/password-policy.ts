export const MIN_PASSWORD_LENGTH = 12;
export const MAX_BCRYPT_BYTES = 72;

export function validatePasswordStrength(password: unknown): { valid: boolean; error?: string } {
  if (typeof password !== "string") {
    return { valid: false, error: "Password is required" };
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    return {
      valid: false,
      error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters long`,
    };
  }
  if (Buffer.byteLength(password, "utf8") > MAX_BCRYPT_BYTES) {
    return {
      valid: false,
      error: `Password must not exceed ${MAX_BCRYPT_BYTES} bytes`,
    };
  }
  return { valid: true };
}
