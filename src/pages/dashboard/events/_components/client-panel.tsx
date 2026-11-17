import { useState } from "react";
import { useMutation } from "convex/react";
import { toast } from "sonner";
import { Copy, LinkSimple } from "@phosphor-icons/react";
import { api } from "@/convex/_generated/api.js";
import type { Doc, Id } from "@/convex/_generated/dataModel.d.ts";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Label } from "@/components/ui/label.tsx";
import { Switch } from "@/components/ui/switch.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { getErrorMessage } from "@/lib/format.ts";

type Props = { event: Doc<"events"> };

export default function ClientPanel({ event }: Props) {
  const save = useMutation(api.events.setClientDetails);
  const setView = useMutation(api.events.setClientView);
  const [form, setForm] = useState({
    clientName: event.clientName ?? "",
    clientPhone: event.clientPhone ?? "",
    clientEmail: event.clientEmail ?? "",
    clientNotes: event.clientNotes ?? "",
  });
  const [busy, setBusy] = useState(false);
  const link = event.clientViewCode ? `${window.location.origin}/client/${event.clientViewCode}` : null;

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await save({ eventId: event._id, ...form });
      toast.success("Client details saved");
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not save"));
    } finally {
      setBusy(false);
    }
  };

  const toggle = async (enabled: boolean, eventId: Id<"events">) => {
    try {
      await setView({ eventId, enabled });
      toast.success(enabled ? "Client link is on" : "Client link turned off");
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not update the link"));
    }
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[1.2fr_1fr]">
      <form onSubmit={submit} className="grid gap-4 border border-border bg-card p-6 sm:grid-cols-2">
        <p className="font-serif text-[26px] tracking-[-0.03em] sm:col-span-2">Client details</p>
        <div className="space-y-2"><Label htmlFor="c-name">Client name</Label><Input id="c-name" value={form.clientName} onChange={set("clientName")} placeholder="Grace Achieng" /></div>
        <div className="space-y-2"><Label htmlFor="c-phone">Phone</Label><Input id="c-phone" value={form.clientPhone} onChange={set("clientPhone")} placeholder="+254 712 345 678" /></div>
        <div className="space-y-2 sm:col-span-2"><Label htmlFor="c-email">Email</Label><Input id="c-email" type="email" value={form.clientEmail} onChange={set("clientEmail")} placeholder="grace@gmail.com" /></div>
        <div className="space-y-2 sm:col-span-2"><Label htmlFor="c-notes">Private notes</Label><Textarea id="c-notes" rows={4} value={form.clientNotes} onChange={set("clientNotes")} placeholder="Deposit paid, final headcount due 1 Dec" /></div>
        <Button type="submit" disabled={busy} className="cursor-pointer rounded-full sm:col-span-2 sm:justify-self-start">Save client details</Button>
      </form>

      <div className="space-y-4 border border-border bg-card p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="font-serif text-[26px] tracking-[-0.03em]">Client view link</p>
            <p className="pt-1 text-[14px] text-muted-foreground">
              Your client can see RSVPs, the gallery and messages. They can't change anything.
            </p>
          </div>
          <Switch className="cursor-pointer" checked={Boolean(link)} onCheckedChange={(c) => void toggle(c, event._id)} aria-label="Client view link" />
        </div>
        {link ? (
          <>
            <div className="flex gap-2">
              <Input readOnly value={link} className="font-mono text-[15px]" onFocus={(e) => e.target.select()} />
              <Button
                size="icon"
                variant="secondary"
                className="cursor-pointer"
                aria-label="Copy link"
                onClick={() => void navigator.clipboard.writeText(link).then(() => toast.success("Link copied"))}
              >
                <Copy />
              </Button>
            </div>
            <Button variant="ghost" size="sm" className="cursor-pointer" onClick={() => void toggle(true, event._id)}>
              <LinkSimple /> Make a new link (old one stops working)
            </Button>
          </>
        ) : (
          <p className="text-[13px] text-muted-foreground">Turn on to get a private link you can send to your client.</p>
        )}
      </div>
    </div>
  );
}
