/** Shared client-side validation for customer identity fields. */
export const CUSTOMER_NAME_MAX_LENGTH = 60;
export const CUSTOMER_PHONE_MAX_LENGTH = 20;

export function cleanCustomerName(value: string): string {
  // Keep Unicode letters/marks, spaces, apostrophes and hyphens only.
  return Array.from(value).filter((char) => /[\p{L}\p{M}\s'-]/u.test(char)).join("").slice(0, CUSTOMER_NAME_MAX_LENGTH);
}

export function validateCustomerName(value: string): string | null {
  const name = value.trim();
  if (!name) return null; // Walk-in customers are allowed.
  if (name.length > CUSTOMER_NAME_MAX_LENGTH) return `Customer name cannot exceed ${CUSTOMER_NAME_MAX_LENGTH} characters.`;
  if (!/^[\p{L}\p{M}]+(?:[ '\u2019-][\p{L}\p{M}]+)*$/u.test(name)) {
    return "Enter a valid name using letters, spaces, apostrophes or hyphens only.";
  }
  return null;
}

export function cleanCustomerPhone(value: string): string {
  // Retain common international formatting while excluding letters, dots and other symbols.
  let cleaned = value.replace(/[^0-9+()\s-]/g, "").slice(0, CUSTOMER_PHONE_MAX_LENGTH);
  // A plus sign is only valid as the first character.
  cleaned = cleaned.replace(/(?!^)\+/g, "");
  return cleaned;
}

export function normalizeCustomerPhone(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return "";
  const digits = trimmed.replace(/\D/g, "");
  if (trimmed.startsWith("+")) return `+${digits}`;
  return digits;
}

export function validateCustomerPhone(value: string): string | null {
  const raw = value.trim();
  if (!raw) return null; // Phone is optional, but if supplied it must be valid.
  if (!/^[+]?([0-9\s()-]+)$/.test(raw)) return "Use digits and optional spaces, brackets or hyphens. Put + before an international country code.";
  const digits = raw.replace(/\D/g, "");
  if (raw.startsWith("+")) {
    if (digits.length < 8 || digits.length > 15 || digits.startsWith("0")) return "Enter a valid international number with country code (8–15 digits).";
    return null;
  }
  if (digits.startsWith("0")) {
    if (digits.length !== 11) return "A Nigerian local number must contain exactly 11 digits.";
    return null;
  }
  return "For an international number, include + and the country code (for example +447911123456).";
}
