import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { ArrowLeft, Copy, Trash, UsersThree } from "@phosphor-icons/react";
import { format, parseISO } from "date-fns";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Label } from "@/components/ui/label.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { getErrorMessage } from "@/lib/format.ts";
import { useBusiness } from "@/hooks/use-business.ts";

function ProfileForm({ name, phone }: { name: string; phone: string }) {
  const update = useMutation(api.business.updateProfile);
  const [businessName, setName] = useState(name);
  const [businessPhone, setPhone] = useState(phone);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await update({ businessName, businessPhone });
      toast.success("Business details saved");
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not save"));
    }
  };
  return (
    <form onSubmit={submit} className="grid gap-4 border border-border bg-card p-6 sm:grid-cols-2">
      <p className="font-serif text-[26px] tracking-[-0.03em] sm:col-span-2">Business details</p>
      <div className="space-y-2"><Label htmlFor="bp-name">Business name</Label><Input id="bp-name" value={businessName} onChange={(e) => setName(e.target.value)} /></div>
      <div className="space-y-2"><Label htmlFor="bp-phone">Phone</Label><Input id="bp-phone" value={businessPhone} onChange={(e) => setPhone(e.target.value)} /></div>
      <Button type="submit" className="cursor-pointer rounded-full sm:col-span-2 sm:justify-self-start">Save</Button>
    </form>
  );
}

function TeamSection() {
  const invite = useQuery(api.team.getInvite, {});
  const members = useQuery(api.team.listMembers, {});
  const regenerate = useMutation(api.team.regenerateInvite);
  const remove = useMutation(api.team.removeMember);
  const link = invite ? `${window.location.origin}/join/${invite.code}` : null;

  const handleRemove = async (memberId: Id<"teamMembers">) => {
    try {
      await remove({ memberId });
      toast.success("Removed from your team");
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not remove"));
    }
  };

  return (
    <div className="space-y-4 border border-border bg-card p-6">
      <div>
        <p className="font-serif text-[26px] tracking-[-0.03em]">Team</p>
        <p className="pt-1 text-[14px] text-muted-foreground">Team members can create and manage all of your events. They sign in with their own account.</p>
      </div>
      {invite === undefined ? (
        <Skeleton className="h-9" />
      ) : link ? (
        <div className="flex gap-2">
          <Input readOnly value={link} className="font-mono text-[15px]" onFocus={(e) => e.target.select()} />
          <Button size="icon" variant="secondary" className="cursor-pointer" aria-label="Copy invite link" onClick={() => void navigator.clipboard.writeText(link).then(() => toast.success("Invite link copied"))}>
            <Copy />
          </Button>
        </div>
      ) : null}
      <Button
        variant={link ? "ghost" : "default"}
        size="sm"
        className="cursor-pointer rounded-full"
        onClick={() => void regenerate({}).then(() => toast.success(link ? "New link made. The old one no longer works." : "Invite link ready"))}
      >
        {link ? "Make a new invite link" : "Create invite link"}
      </Button>

      <div className="pt-2">
        {members === undefined ? (
          <div className="space-y-2">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-12" />)}</div>
        ) : members.length === 0 ? (
          <Empty className="border border-dashed border-border py-8">
            <EmptyHeader>
              <EmptyMedia variant="icon"><UsersThree /></EmptyMedia>
              <EmptyTitle>No team members yet</EmptyTitle>
              <EmptyDescription>Send your invite link to the people who help you run events.</EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <div className="divide-y divide-border border border-border">
            {members.map((m) => (
              <div key={m._id} className="flex items-center justify-between gap-3 p-3">
                <div className="min-w-0">
                  <p className="truncate font-medium">{m.name ?? m.email ?? "Team member"}</p>
                  <p className="truncate text-[12px] text-muted-foreground">{m.email} &middot; joined {format(parseISO(m.joinedAt), "d MMM yyyy")}</p>
                </div>
                <Button variant="ghost" size="icon" className="cursor-pointer" aria-label="Remove team member" onClick={() => void handleRemove(m._id)}>
                  <Trash />
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function TeamsIBelongTo() {
  const { account } = useBusiness();
  const leave = useMutation(api.team.leave);
  if (!account || account.teams.length === 0) return null;
  return (
    <div className="space-y-3 border border-border bg-card p-6">
      <p className="font-serif text-[26px] tracking-[-0.03em]">Teams you're on</p>
      {account.teams.map((t) => (
        <div key={t.ownerId} className="flex items-center justify-between gap-3">
          <p className="truncate">{t.businessName}</p>
          <Button variant="ghost" size="sm" className="cursor-pointer" onClick={() => void leave({ ownerId: t.ownerId }).then(() => toast.success("You left the team"))}>
            Leave
          </Button>
        </div>
      ))}
    </div>
  );
}

export default function BusinessSettingsPage() {
  const { account, isBusiness } = useBusiness();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link to="/dashboard" className="flex items-center gap-1.5 text-[13px] text-muted-foreground hover:text-foreground">
        <ArrowLeft /> Back
      </Link>
      <h1 className="font-serif text-[clamp(2.5rem,5vw,4rem)] leading-none tracking-[-0.05em]">Business &amp; team</h1>
      {account === undefined ? (
        <Skeleton className="h-60" />
      ) : isBusiness ? (
        <>
          <ProfileForm key={account.businessName} name={account.businessName ?? ""} phone={account.businessPhone ?? ""} />
          <TeamSection />
        </>
      ) : (
        <p className="border border-dashed border-border p-6 text-muted-foreground">
          Team tools are part of business accounts. Request one from your dashboard.
        </p>
      )}
      <TeamsIBelongTo />
    </div>
  );
}
