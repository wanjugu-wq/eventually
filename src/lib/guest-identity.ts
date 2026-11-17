// Guests have no accounts: a random per-device key ties uploads and messages to this device
const KEY_STORAGE = "eventually-guest-key";
const NAME_STORAGE = "eventually-guest-name";

function randomKey(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export function getGuestKey(): string {
  try {
    const existing = localStorage.getItem(KEY_STORAGE);
    if (existing && existing.length >= 16) return existing;
    const key = randomKey();
    localStorage.setItem(KEY_STORAGE, key);
    return key;
  } catch {
    return randomKey();
  }
}

export function getGuestName(): string {
  try {
    return localStorage.getItem(NAME_STORAGE) ?? "";
  } catch {
    return "";
  }
}

export function saveGuestName(name: string): void {
  try {
    localStorage.setItem(NAME_STORAGE, name.trim());
  } catch {
    // Storage unavailable (private mode); name just won't be remembered
  }
}
