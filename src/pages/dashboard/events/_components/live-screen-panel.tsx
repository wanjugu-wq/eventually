import { useMutation } from "convex/react";
import { toast } from "sonner";
import { Television } from "@phosphor-icons/react";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { Button } from "@/components/ui/button.tsx";
import { Label } from "@/components/ui/label.tsx";
import { Switch } from "@/components/ui/switch.tsx";
import { getErrorMessage } from "@/lib/format.ts";

type Props = { event: { _id: Id<"events">; liveShowMessages?: boolean } };

export default function LiveScreenPanel({ event }: Props) {
  const setShowMessages = useMutation(api.liveScreen.setShowMessages);

  const handleToggle = async (show: boolean) => {
    try {
      await setShowMessages({ eventId: event._id, show });
      toast.success(show ? "Messages will appear on the screen" : "Messages hidden from the screen");
    } catch (e) {
      toast.error(getErrorMessage(e, "Could not update"));
    }
  };

  return (
    <div className="max-w-2xl space-y-8">
      <div className="space-y-3 border border-border bg-card p-6">
        <Television size={28} weight="light" className="text-muted-foreground" />
        <h2 className="font-serif text-[28px] leading-none tracking-[-0.04em]">Live Screen</h2>
        <p className="text-[14px] text-muted-foreground">
          A full-screen slideshow for the venue projector or TV. Guest photos appear within seconds of being uploaded,
          with a scannable QR code so more guests can join in.
        </p>
        <Button className="cursor-pointer" onClick={() => window.open(`/live/${event._id}`, "_blank", "noopener")}>
          Open Live Screen
        </Button>
        <p className="text-[12px] text-muted-foreground">
          Open it on the laptop connected to the screen while signed in. Press F for full screen, Space to pause, arrow keys to skip.
        </p>
      </div>

      <div className="flex items-start justify-between gap-6 border border-border bg-card p-6">
        <div className="space-y-1">
          <Label htmlFor="live-messages" className="text-[15px]">Show guest messages on screen</Label>
          <p className="text-[13px] text-muted-foreground">
            Messages are private to you by default. Turn this on and guest messages, with their names, will be shown publicly on the venue screen.
          </p>
        </div>
        <Switch id="live-messages" checked={event.liveShowMessages === true} onCheckedChange={(v) => void handleToggle(v)} />
      </div>
    </div>
  );
}