import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { toast } from "sonner";
import { PaperPlaneTilt } from "@phosphor-icons/react";
import { format } from "date-fns";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Label } from "@/components/ui/label.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { getErrorMessage } from "@/lib/format.ts";
import { getGuestName, saveGuestName } from "@/lib/guest-identity.ts";

type Props = { eventId: Id<"events">; pass: string | undefined; guestKey: string; hosts: string };

export default function GuestMessageForm({ eventId, pass, guestKey, hosts }: Props) {
  const mine = useQuery(api.messages.listMine, { eventId, pass, guestKey });
  const send = useMutation(api.messages.send);
  const [name, setName] = useState(getGuestName);
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return toast.error("Please enter your name");
    if (!body.trim()) return toast.error("Write a message first");
    setBusy(true);
    try {
      await send({ eventId, pass, guestKey, guestName: name, body });
      saveGuestName(name);
      setBody("");
      toast.success(`Your message is on its way to ${hosts}`);
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not send your message"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={submit} className="space-y-4 border border-border bg-card p-5 md:p-6">
        <div className="space-y-2">
          <Label htmlFor="msg-name">Your name</Label>
          <Input id="msg-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Maya Wanjiku" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="msg-body">Your message</Label>
          <Textarea
            id="msg-body"
            rows={5}
            maxLength={2000}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Wishing you a lifetime of laughter and love..."
            className="font-mono text-[20px] leading-snug"
          />
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[13px] text-muted-foreground">Only {hosts} will read this.</p>
          <Button type="submit" disabled={busy} className="cursor-pointer rounded-full">
            <PaperPlaneTilt /> Send message
          </Button>
        </div>
      </form>

      {mine && mine.length > 0 && (
        <div className="space-y-3">
          <p className="text-[11px] uppercase tracking-[0.22em] text-muted-foreground">You sent</p>
          {mine.map((m) => (
            <div key={m._id} className="border-l-2 border-foreground/30 pl-4">
              <p className="whitespace-pre-wrap font-mono text-[20px] leading-snug">{m.body}</p>
              <p className="pt-1 text-[12px] text-muted-foreground">{format(m._creationTime, "d MMM, HH:mm")}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
