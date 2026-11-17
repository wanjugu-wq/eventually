export const GIFT_TYPES = [
  { value: "physical", label: "Physical gift" },
  { value: "group", label: "Group contribution" },
  { value: "voucher", label: "Voucher" },
  { value: "service", label: "Service" },
  { value: "cash", label: "Cash" },
  { value: "custom", label: "Custom" },
] as const;

export type GiftType = (typeof GIFT_TYPES)[number]["value"];

export function giftTypeLabel(type: GiftType): string {
  return GIFT_TYPES.find((t) => t.value === type)?.label ?? type;
}

// Pledge codes live on the guest's device so only they can return a pledge
const KEY = "eventually-pledges";

export function getPledges(): Record<string, string> {
  try {
    const raw = localStorage.getItem(KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : {};
    return typeof parsed === "object" && parsed !== null ? (parsed as Record<string, string>) : {};
  } catch {
    return {};
  }
}

export function savePledge(giftId: string, code: string | null): void {
  const all = getPledges();
  if (code) all[giftId] = code;
  else delete all[giftId];
  localStorage.setItem(KEY, JSON.stringify(all));
}
