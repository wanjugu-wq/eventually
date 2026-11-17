// Shared by backend (validation) and host dashboard (display). Pure, no secrets stored here.
export const QR_INTERVALS = [2, 5, 15, 60] as const;

export function qrWindow(intervalMinutes: number, now: number = Date.now()): number {
  return Math.floor(now / (intervalMinutes * 60_000));
}

export async function qrToken(secret: string, window: number): Promise<string> {
  const bytes = new TextEncoder().encode(`${secret}:${window}`);
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(hash).slice(0, 6), (b) => b.toString(16).padStart(2, "0")).join("");
}

// Accept the current and previous window so a scan right at the switch still works
export async function isValidQrToken(
  secret: string,
  intervalMinutes: number,
  token: string,
  now: number = Date.now(),
): Promise<boolean> {
  const current = qrWindow(intervalMinutes, now);
  for (const w of [current, current - 1]) {
    if ((await qrToken(secret, w)) === token) return true;
  }
  return false;
}

export function msUntilNextWindow(intervalMinutes: number, now: number = Date.now()): number {
  const size = intervalMinutes * 60_000;
  return size - (now % size);
}

// Crypto-random so invite and handover links can't be guessed
export function randomCode(length = 24): string {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => (b % 36).toString(36)).join("");
}
