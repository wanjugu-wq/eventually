import { useState } from "react";
import { useMutation } from "convex/react";
import { QRCodeCanvas } from "qrcode.react";
import { toast } from "sonner";
import { ArrowSquareOut, ArrowsClockwise, ArrowsOut, Copy, DownloadSimple, LockKey } from "@phosphor-icons/react";
import { api } from "@/convex/_generated/api.js";
import type { Doc } from "@/convex/_generated/dataModel.d.ts";
import { QR_INTERVALS } from "@/convex/lib/qr.ts";
import { Button } from "@/components/ui/button.tsx";
import { Switch } from "@/components/ui/switch.tsx";
import { Label } from "@/components/ui/label.tsx";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select.tsx";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog.tsx";
import { getErrorMessage } from "@/lib/format.ts";
import { formatCountdown, useRotatingToken } from "../_hooks/use-rotating-token.ts";
import QrFullscreen from "./qr-fullscreen.tsx";

const intervalLabel = (m: number) => (m < 60 ? `Every ${m} minutes` : "Every hour");

export default function ShareCard({ event }: { event: Doc<"events"> }) {
  const setQrMode = useMutation(api.events.setQrMode);
  const resetQrAccess = useMutation(api.events.resetQrAccess);
  const [fullscreen, setFullscreen] = useState(false);
  const rotating = event.qrMode === "rotating";
  const interval = event.qrIntervalMinutes ?? 5;
  const { token, secondsLeft } = useRotatingToken(rotating ? event.qrSecret : undefined, interval);

  const baseUrl = `${window.location.origin}/e/${event.slug}`;
  const qrUrl = rotating && token ? `${baseUrl}?t=${token}` : baseUrl;

  const run = async (fn: () => Promise<null>, success: string) => {
    try {
      await fn();
      toast.success(success);
    } catch (e) {
      toast.error(getErrorMessage(e, "Could not update QR settings"));
    }
  };

  const download = () => {
    const canvas = document.getElementById("event-qr");
    if (!(canvas instanceof HTMLCanvasElement)) return;
    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = `${event.slug}-qr.png`;
    a.click();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-6 border border-border bg-card p-6 sm:flex-row sm:items-center">
        <div className="mx-auto shrink-0 sm:mx-0">
          <div className="bg-white p-3">
            {rotating && !token ? (
              <div className="size-[148px] animate-pulse bg-[#efece6]" />
            ) : (
              <QRCodeCanvas id="event-qr" value={qrUrl} size={148} fgColor="#242321" />
            )}
          </div>
          {rotating && (
            <p className="pt-2 text-center text-[12px] tabular-nums text-muted-foreground">
              Changes in {formatCountdown(secondsLeft)}
            </p>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] uppercase tracking-[0.22em] text-muted-foreground">
            {rotating ? "Live rotating QR" : "Invitation QR"}
          </p>
          <p className="pt-2 font-mono text-[22px] leading-tight">
            {rotating
              ? "Show this live at the venue. Screenshots and forwarded links stop working when it changes."
              : "Guests scan this to open your event page and RSVP."}
          </p>
          {!rotating && <p className="truncate pt-2 text-[13px] text-muted-foreground">{baseUrl}</p>}
          <div className="flex flex-wrap gap-2 pt-4">
            {rotating ? (
              <Button size="sm" className="cursor-pointer" onClick={() => setFullscreen(true)} disabled={!token}>
                <ArrowsOut /> Show full screen
              </Button>
            ) : (
              <>
                <Button size="sm" className="cursor-pointer" onClick={() => navigator.clipboard.writeText(baseUrl).then(() => toast.success("Link copied"))}>
                  <Copy /> Copy link
                </Button>
                <Button size="sm" variant="secondary" className="cursor-pointer" onClick={download}>
                  <DownloadSimple /> Download QR
                </Button>
              </>
            )}
            <Button size="sm" variant="ghost" asChild className="cursor-pointer">
              <a href={qrUrl} target="_blank" rel="noreferrer"><ArrowSquareOut /> Open guest page</a>
            </Button>
          </div>
        </div>
      </div>

      <div className="border border-border bg-card p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <Label htmlFor="qr-rotating" className="flex items-center gap-2 text-[15px]">
              <LockKey /> Private rotating QR
            </Label>
            <p className="pt-1 text-[13px] text-muted-foreground">
              Only guests who scan the current code can open your event. Once in, their device stays in.
            </p>
          </div>
          <Switch
            id="qr-rotating"
            className="cursor-pointer"
            checked={rotating}
            onCheckedChange={(on) =>
              void run(
                () => setQrMode({ eventId: event._id, mode: on ? "rotating" : "open", intervalMinutes: interval }),
                on ? "Rotating QR is on" : "Event link is open again",
              )
            }
          />
        </div>

        {rotating && (
          <div className="flex flex-col gap-4 pt-6 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-2">
              <Label>Code changes</Label>
              <Select
                value={String(interval)}
                onValueChange={(v) =>
                  void run(() => setQrMode({ eventId: event._id, mode: "rotating", intervalMinutes: Number(v) }), "Rotation updated")
                }
              >
                <SelectTrigger className="w-48 cursor-pointer"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {QR_INTERVALS.map((m) => (
                    <SelectItem key={m} value={String(m)} className="cursor-pointer">{intervalLabel(m)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button size="sm" variant="ghost" className="cursor-pointer text-destructive hover:text-destructive">
                  <ArrowsClockwise /> Revoke all guest access
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Revoke all guest access?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Every guest device will be locked out and must scan the live QR again. Use this if your event link was shared with people outside your guest list.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel className="cursor-pointer">Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    className="cursor-pointer"
                    onClick={() => void run(() => resetQrAccess({ eventId: event._id }), "All guest access revoked")}
                  >
                    Revoke access
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        )}
      </div>

      {fullscreen && token && (
        <QrFullscreen
          url={qrUrl}
          title={event.hosts}
          countdown={formatCountdown(secondsLeft)}
          onClose={() => setFullscreen(false)}
        />
      )}
    </div>
  );
}
