export function saveSubCache(sub: any) {
  try { localStorage.setItem("linko-sub-cache", JSON.stringify(sub)); } catch {}
}
export function getSubCache(): any | null {
  try { const raw = localStorage.getItem("linko-sub-cache"); return raw ? JSON.parse(raw) : null; } catch { return null; }
}
