import { useEffect, useState } from "react";
import { msUntilNextWindow, qrToken, qrWindow } from "@/convex/lib/qr.ts";

type Rotating = { token: string | null; secondsLeft: number };

// Recomputes the live QR token at each window boundary and ticks a countdown every second
export function useRotatingToken(secret: string | undefined, intervalMinutes: number): Rotating {
  const [now, setNow] = useState(() => Date.now());
  const [token, setToken] = useState<string | null>(null);
  const window = qrWindow(intervalMinutes, now);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!secret) return;
    let cancelled = false;
    void qrToken(secret, window).then((t) => {
      if (!cancelled) setToken(t);
    });
    return () => {
      cancelled = true;
    };
  }, [secret, window]);

  return { token: secret ? token : null, secondsLeft: Math.ceil(msUntilNextWindow(intervalMinutes, now) / 1000) };
}

export function formatCountdown(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}
