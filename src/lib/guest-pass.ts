// Device pass for rotating-QR events, stored per event so guests stay in after one scan
const KEY = "eventually-passes";

function readAll(): Record<string, string> {
  try {
    const raw = localStorage.getItem(KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : {};
    return typeof parsed === "object" && parsed !== null ? (parsed as Record<string, string>) : {};
  } catch {
    return {};
  }
}

export function getGuestPass(slug: string): string | undefined {
  return readAll()[slug];
}

export function saveGuestPass(slug: string, pass: string | null): void {
  const all = readAll();
  if (pass) all[slug] = pass;
  else delete all[slug];
  localStorage.setItem(KEY, JSON.stringify(all));
}
