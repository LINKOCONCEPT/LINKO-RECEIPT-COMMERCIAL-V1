export function normalizePhoneNumber(phone?: string | null): string | null {
  if (!phone) return null;
  let p = String(phone).trim().replace(/[\s\-()]/g, "");
  if (p.startsWith("+234")) p = "0" + p.slice(4);
  else if (p.startsWith("234") && p.length === 13) p = "0" + p.slice(3);
  return p || null;
}