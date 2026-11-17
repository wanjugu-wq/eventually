import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { toast } from "sonner";
import { Bell, Gift, Plus, Trash, ArrowCounterClockwise, X } from "@phosphor-icons/react";
import { api } from "@/convex/_generated/api.js";
import type { Doc, Id } from "@/convex/_generated/dataModel.d.ts";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Label } from "@/components/ui/label.tsx";
import { Badge } from "@/components/ui/badge.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog.tsx";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { GIFT_TYPES, giftTypeLabel, type GiftType } from "@/lib/gifts.ts";
import { formatKes, getErrorMessage } from "@/lib/format.ts";
import { formatDistanceToNow } from "date-fns";

type GiftStatus = Doc<"gifts">["status"];
const STATUS_LABEL: Record<GiftStatus, string> = {
  available: "Available",
  pledged: "Pledged",
  confirmed: "Confirmed",
  received: "Received",
};

function AddGiftDialog({ eventId, open, onOpenChange }: { eventId: Id<"events">; open: boolean; onOpenChange: (o: boolean) => void }) {
  const create = useMutation(api.gifts.create);
  const [name, setName] = useState("");
  const [giftType, setGiftType] = useState<GiftType>("physical");
  const [price, setPrice] = useState("");
  const [link, setLink] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return toast.error("Give the gift a name");
    setSaving(true);
    try {
      await create({
        eventId,
        name: name.trim(),
        giftType,
        price: price ? Number(price) : undefined,
        link: link.trim() || undefined,
        description: description.trim() || undefined,
      });
      toast.success("Gift added");
      setName(""); setPrice(""); setLink(""); setDescription("");
      onOpenChange(false);
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not add gift"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader><DialogTitle className="font-serif text-[30px] tracking-[-0.04em]">Add a gift</DialogTitle></DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-2"><Label htmlFor="g-name">Gift</Label><Input id="g-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Dinner set for 8" /></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="g-type">Type</Label>
              <select id="g-type" value={giftType} onChange={(e) => setGiftType(e.target.value as GiftType)} className="h-9 w-full cursor-pointer rounded-md border border-input bg-transparent px-3 text-sm">
                {GIFT_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
            </div>
            <div className="space-y-2"><Label htmlFor="g-price">Price in KES (optional)</Label><Input id="g-price" type="number" min={0} value={price} onChange={(e) => setPrice(e.target.value)} placeholder="12000" /></div>
          </div>
          <div className="space-y-2"><Label htmlFor="g-link">Shop link (optional)</Label><Input id="g-link" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://..." /></div>
          <div className="space-y-2"><Label htmlFor="g-desc">Note for guests (optional)</Label><Input id="g-desc" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="White, any brand" /></div>
          <Button type="submit" disabled={saving} className="w-full cursor-pointer rounded-full">Add gift</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function Alerts({ eventId }: { eventId: Id<"events"> }) {
  const alerts = useQuery(api.gifts.unreadAlerts, { eventId });
  const dismiss = useMutation(api.gifts.dismissAlerts);
  if (!alerts || alerts.length === 0) return null;
  return (
    <div className="mb-6 border border-foreground bg-card p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="flex items-center gap-2 font-medium"><Bell weight="fill" /> {alerts.length} gift{alerts.length > 1 ? "s" : ""} returned</p>
        <Button size="sm" variant="ghost" className="cursor-pointer" onClick={() => void dismiss({ eventId })}><X /> Dismiss</Button>
      </div>
      <ul className="space-y-1 pt-2 text-[14px] text-muted-foreground">
        {alerts.map((a) => (
          <li key={a._id}>{a.gifterName} returned <span className="text-foreground">{a.giftName}</span> &middot; {formatDistanceToNow(new Date(a.createdAt), { addSuffix: true })}</li>
        ))}
      </ul>
    </div>
  );
}

export default function GiftManager({ eventId }: { eventId: Id<"events"> }) {
  const gifts = useQuery(api.gifts.listForHost, { eventId });
  const setStatus = useMutation(api.gifts.setStatus);
  const release = useMutation(api.gifts.release);
  const remove = useMutation(api.gifts.remove);
  const [open, setOpen] = useState(false);

  const run = (p: Promise<unknown>, ok: string) =>
    p.then(() => toast.success(ok)).catch((e: unknown) => toast.error(getErrorMessage(e, "Something went wrong")));

  const counts = (gifts ?? []).reduce<Record<GiftStatus, number>>(
    (acc, g) => ({ ...acc, [g.status]: acc[g.status] + 1 }),
    { available: 0, pledged: 0, confirmed: 0, received: 0 },
  );

  return (
    <div>
      <Alerts eventId={eventId} />
      <div className="flex flex-col gap-3 pb-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[14px] text-muted-foreground">
          {counts.available} available &middot; {counts.pledged} pledged &middot; {counts.confirmed} confirmed &middot; {counts.received} received
        </p>
        <Button size="sm" className="cursor-pointer rounded-full" onClick={() => setOpen(true)}><Plus /> Add gift</Button>
      </div>

      {gifts === undefined ? (
        <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-20" />)}</div>
      ) : gifts.length === 0 ? (
        <Empty className="border border-dashed border-border py-14">
          <EmptyHeader>
            <EmptyMedia variant="icon"><Gift /></EmptyMedia>
            <EmptyTitle>Your giftbook is empty</EmptyTitle>
            <EmptyDescription>Add gifts you'd love. Guests pledge them from your event page.</EmptyDescription>
          </EmptyHeader>
          <EmptyContent><Button size="sm" className="cursor-pointer" onClick={() => setOpen(true)}>Add first gift</Button></EmptyContent>
        </Empty>
      ) : (
        <div className="divide-y divide-border border border-border bg-card">
          {gifts.map((g) => (
            <div key={g._id} className="grid gap-3 p-4 md:grid-cols-[1.5fr_1.3fr_auto] md:items-center">
              <div className="min-w-0">
                <p className="truncate font-medium">{g.name}</p>
                <p className="text-[13px] text-muted-foreground">
                  {giftTypeLabel(g.giftType)}{g.price ? ` · ${formatKes(g.price)}` : ""}
                </p>
              </div>
              <div className="min-w-0 text-[13px]">
                {g.gifterName ? (
                  <>
                    <p className="truncate"><span className="text-muted-foreground">From</span> {g.gifterName}{g.gifterContact ? ` · ${g.gifterContact}` : ""}</p>
                    {g.gifterNote && <p className="truncate font-mono text-[17px] text-muted-foreground">{g.gifterNote}</p>}
                  </>
                ) : (
                  <p className="text-muted-foreground">Not pledged yet</p>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {g.status === "available" ? (
                  <Badge variant="secondary">Available</Badge>
                ) : (
                  <select
                    value={g.status}
                    aria-label="Gift status"
                    onChange={(e) => void run(setStatus({ giftId: g._id, status: e.target.value as Exclude<GiftStatus, "available"> }), "Status updated")}
                    className="h-8 cursor-pointer rounded-md border border-input bg-transparent px-2 text-[13px]"
                  >
                    {(["pledged", "confirmed", "received"] as const).map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
                  </select>
                )}
                {g.status !== "available" && (
                  <Button size="icon" variant="ghost" className="cursor-pointer" aria-label="Make available again" onClick={() => void run(release({ giftId: g._id }), "Gift is available again")}>
                    <ArrowCounterClockwise />
                  </Button>
                )}
                <Button size="icon" variant="ghost" className="cursor-pointer" aria-label="Delete gift" onClick={() => void run(remove({ giftId: g._id }), "Gift deleted")}>
                  <Trash />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
      <AddGiftDialog eventId={eventId} open={open} onOpenChange={setOpen} />
    </div>
  );
}
