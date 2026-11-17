import { useState } from "react";
import { useMutation } from "convex/react";
import { toast } from "sonner";
import { Briefcase, Clock } from "@phosphor-icons/react";
import { api } from "@/convex/_generated/api.js";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Label } from "@/components/ui/label.tsx";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog.tsx";
import { getErrorMessage } from "@/lib/format.ts";

const PERKS = [
  "Manage many client events in one place",
  "Client details and a view-only link for each client",
  "Invite your team to help run events",
  "30 guest uploads per person instead of 15",
];

type Props = { status: "pending" | "approved" | "rejected" | null };

export default function BusinessUpgradeCard({ status }: Props) {
  const request = useMutation(api.business.requestUpgrade);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);

  if (status === "approved") return null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await request({ businessName: name, businessPhone: phone });
      toast.success("Request sent. We'll be in touch to confirm.");
      setOpen(false);
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not send your request"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mb-10 flex flex-col gap-5 border border-border bg-card p-6 md:flex-row md:items-center md:justify-between">
      <div className="flex gap-4">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-secondary">
          {status === "pending" ? <Clock size={20} /> : <Briefcase size={20} />}
        </span>
        <div>
          <p className="font-serif text-[26px] leading-tight tracking-[-0.03em]">
            {status === "pending" ? "Business request under review" : "Planning events for clients?"}
          </p>
          <p className="pt-1 text-[14px] text-muted-foreground">
            {status === "pending"
              ? "We'll contact you to confirm pricing per event, then switch your account on."
              : status === "rejected"
                ? "Your last request wasn't approved. Get in touch or send a new request."
                : PERKS.join(" · ")}
          </p>
        </div>
      </div>
      {status !== "pending" && (
        <Button className="cursor-pointer self-start rounded-full md:self-center" onClick={() => setOpen(true)}>
          Request a business account
        </Button>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-serif text-[30px] tracking-[-0.04em]">Business account</DialogTitle>
            <DialogDescription>Business accounts are priced per event. We'll reach out to confirm before switching you on.</DialogDescription>
          </DialogHeader>
          <ul className="space-y-1.5 text-[14px]">
            {PERKS.map((p) => <li key={p} className="flex gap-2"><span className="text-muted-foreground">&mdash;</span>{p}</li>)}
          </ul>
          <form onSubmit={submit} className="space-y-4 pt-2">
            <div className="space-y-2"><Label htmlFor="b-name">Business name</Label><Input id="b-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Savannah Events Co." /></div>
            <div className="space-y-2"><Label htmlFor="b-phone">Phone</Label><Input id="b-phone" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+254 712 345 678" /></div>
            <Button type="submit" disabled={busy} className="w-full cursor-pointer rounded-full">Send request</Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
