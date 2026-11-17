import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { toast } from "sonner";
import { ArrowSquareOut, CheckCircle, Gift, Lock } from "@phosphor-icons/react";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Label } from "@/components/ui/label.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog.tsx";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { getPledges, giftTypeLabel, savePledge } from "@/lib/gifts.ts";
import { formatKes, getErrorMessage } from "@/lib/format.ts";

type Target = { id: Id<"gifts">; name: string };

type Props = { eventId: Id<"events">; hosts: string; pass: string | undefined };

export default function Giftbook({ eventId, hosts, pass }: Props) {
  const gifts = useQuery(api.gifts.listPublic, { eventId, pass });
  const pledge = useMutation(api.gifts.pledge);
  const returnPledge = useMutation(api.gifts.returnPledge);
  const [pledges, setPledges] = useState(getPledges);
  const [target, setTarget] = useState<Target | null>(null);
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!target) return;
    if (!name.trim()) return toast.error("Please enter your name");
    setBusy(true);
    try {
      const { pledgeCode } = await pledge({ giftId: target.id, pass, gifterName: name, gifterContact: contact || undefined, gifterNote: note || undefined });
      savePledge(target.id, pledgeCode);
      setPledges(getPledges());
      toast.success(`You pledged ${target.name}`);
      setTarget(null);
      setNote("");
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not pledge this gift"));
    } finally {
      setBusy(false);
    }
  };

  const handleReturn = async (giftId: Id<"gifts">) => {
    const code = pledges[giftId];
    if (!code) return;
    try {
      await returnPledge({ giftId, pledgeCode: code });
      savePledge(giftId, null);
      setPledges(getPledges());
      toast.success("Gift returned. It's available to others again.");
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not return this gift"));
    }
  };

  if (gifts === undefined) {
    return <div className="grid gap-3 sm:grid-cols-2">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28" />)}</div>;
  }
  if (gifts.length === 0) {
    return (
      <Empty className="border border-dashed border-border py-12">
        <EmptyHeader>
          <EmptyMedia variant="icon"><Gift /></EmptyMedia>
          <EmptyTitle>No gifts listed yet</EmptyTitle>
          <EmptyDescription>{hosts} haven't added their giftbook yet. Check back soon.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2">
        {gifts.map((g) => {
          const mine = Boolean(pledges[g._id]) && !g.available;
          return (
            <div key={g._id} className={`flex flex-col justify-between gap-4 border p-5 ${mine ? "border-foreground bg-card" : g.available ? "border-border bg-card" : "border-border bg-secondary/60"}`}>
              <div className="min-w-0">
                <p className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">{giftTypeLabel(g.giftType)}</p>
                <p className={`pt-1 font-serif text-[26px] leading-tight tracking-[-0.03em] ${g.available || mine ? "" : "text-muted-foreground"}`}>{g.name}</p>
                {g.description && <p className="pt-1 text-[13px] text-muted-foreground">{g.description}</p>}
                <div className="flex flex-wrap items-center gap-3 pt-2 text-[13px]">
                  {g.price !== undefined && <span>{formatKes(g.price)}</span>}
                  {g.link && (
                    <a href={g.link} target="_blank" rel="noreferrer" className="flex items-center gap-1 underline underline-offset-4">
                      <ArrowSquareOut size={13} /> View
                    </a>
                  )}
                </div>
              </div>
              {mine ? (
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-[13px]"><CheckCircle weight="fill" /> You pledged this</span>
                  <Button size="sm" variant="ghost" className="cursor-pointer" onClick={() => void handleReturn(g._id)}>Return gift</Button>
                </div>
              ) : g.available ? (
                <Button size="sm" className="cursor-pointer self-start rounded-full" onClick={() => setTarget({ id: g._id, name: g.name })}>Pledge this gift</Button>
              ) : (
                <span className="flex items-center gap-1.5 text-[13px] text-muted-foreground"><Lock /> Already pledged</span>
              )}
            </div>
          );
        })}
      </div>

      <Dialog open={target !== null} onOpenChange={(o) => !o && setTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-serif text-[30px] tracking-[-0.04em]">Pledge {target?.name}</DialogTitle>
            <DialogDescription>Only {hosts} will see who it's from. You can return it later from this device.</DialogDescription>
          </DialogHeader>
          <form onSubmit={submit} className="space-y-4">
            <div className="space-y-2"><Label htmlFor="p-name">Your name</Label><Input id="p-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Maya Wanjiku" /></div>
            <div className="space-y-2"><Label htmlFor="p-contact">Phone or email (optional)</Label><Input id="p-contact" value={contact} onChange={(e) => setContact(e.target.value)} placeholder="+254 712 345 678" /></div>
            <div className="space-y-2"><Label htmlFor="p-note">A note (optional)</Label><Textarea id="p-note" rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="With love from the Wanjiku family" /></div>
            <Button type="submit" disabled={busy} className="w-full cursor-pointer rounded-full">Confirm pledge</Button>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
