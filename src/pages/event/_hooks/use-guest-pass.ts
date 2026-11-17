import { useEffect, useRef, useState } from "react";
import { useMutation } from "convex/react";
import { useSearchParams } from "react-router-dom";
import { api } from "@/convex/_generated/api.js";
import { getErrorMessage } from "@/lib/format.ts";
import { getGuestPass, saveGuestPass } from "@/lib/guest-pass.ts";

type PassState = {
  pass: string | undefined;
  redeeming: boolean;
  scanError: string | null;
};

// Exchanges a scanned QR token (?t=...) for a lasting device pass, then cleans the URL
export function useGuestPass(slug: string): PassState {
  const [params, setParams] = useSearchParams();
  const token = params.get("t");
  const redeem = useMutation(api.events.redeemQr);
  const [pass, setPass] = useState(() => getGuestPass(slug));
  const [redeeming, setRedeeming] = useState(Boolean(token));
  const [scanError, setScanError] = useState<string | null>(null);
  const started = useRef(false);

  useEffect(() => {
    if (!token || started.current) return;
    started.current = true;
    redeem({ slug, token })
      .then(({ pass: newPass }) => {
        if (newPass) {
          saveGuestPass(slug, newPass);
          setPass(newPass);
        }
      })
      .catch((e: unknown) => setScanError(getErrorMessage(e, "This QR code could not be verified")))
      .finally(() => {
        setRedeeming(false);
        setParams({}, { replace: true });
      });
  }, [token, slug, redeem, setParams]);

  return { pass, redeeming, scanError };
}
