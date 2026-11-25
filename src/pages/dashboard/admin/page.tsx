import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { toast } from "sonner";
import { Briefcase } from "@phosphor-icons/react";
import { format, parseISO } from "date-fns";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import BackButton from "@/components/back-button.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs.tsx";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { getErrorMessage } from "@/lib/format.ts";
import { useBusiness } from "@/hooks/use-business.ts";

type Status = "pending" | "approved" | "rejected";

function RequestList({ status }: { status: Status }) {
  const rows = useQuery(api.business.listRequests, { status });
  const setStatus = useMutation(api.business.setStatus);

  const act = async (userId: Id<"users">, next: "approved" | "rejected") => {
    try {
      await setStatus({ userId, status: next });
      toast.success(next === "approved" ? "Business account approved" : "Request declined");
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not update"));
    }
  };

  if (rows === undefined) {
    return <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-20" />)}</div>;
  }
  if (rows.length === 0) {
    return (
      <Empty className="border border-dashed border-border py-12">
        <EmptyHeader>
          <EmptyMedia variant="icon"><Briefcase /></EmptyMedia>
          <EmptyTitle>Nothing here</EmptyTitle>
          <EmptyDescription>{status === "pending" ? "No one is waiting for approval." : `No ${status} business accounts.`}</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }
  return (
    <div className="divide-y divide-border border border-border bg-card">
      {rows.map((r) => (
        <div key={r._id} className="flex flex-col gap-3 p-4 md:flex-row md:items-center md:justify-between">
          <div className="min-w-0">
            <p className="truncate font-serif text-[22px] tracking-[-0.03em]">{r.businessName ?? "Unnamed business"}</p>
            <p className="truncate text-[13px] text-muted-foreground">
              {[r.name, r.email, r.businessPhone].filter(Boolean).join(" · ")}
            </p>
            {r.businessRequestedAt && (
              <p className="text-[12px] text-muted-foreground">Requested {format(parseISO(r.businessRequestedAt), "d MMM yyyy, HH:mm")}</p>
            )}
          </div>
          <div className="flex gap-2">
            {status !== "approved" && <Button size="sm" className="cursor-pointer rounded-full" onClick={() => void act(r._id, "approved")}>Approve</Button>}
            {status !== "rejected" && (
              <Button size="sm" variant="ghost" className="cursor-pointer" onClick={() => void act(r._id, "rejected")}>
                {status === "approved" ? "Revoke" : "Decline"}
              </Button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

export default function AdminPage() {
  const { account, isAdmin } = useBusiness();
  const [status, setStatus] = useState<Status>("pending");

  if (account === undefined) return <Skeleton className="h-60" />;
  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-4xl">
        <BackButton to="/dashboard" label="All events" />
        <p className="py-20 text-center text-muted-foreground">This page is only for the app owner.</p>
      </div>
    );
  }
  return (
    <div className="mx-auto max-w-4xl">
      <BackButton to="/dashboard" label="All events" />
      <p className="pt-4 text-[12px] uppercase tracking-[0.22em] text-muted-foreground">Admin</p>
      <h1 className="pt-2 pb-8 font-serif text-[clamp(2.5rem,5vw,4rem)] leading-none tracking-[-0.05em]">Business accounts</h1>
      <Tabs value={status} onValueChange={(v) => setStatus(v === "approved" || v === "rejected" ? v : "pending")}>
        <TabsList>
          <TabsTrigger value="pending" className="cursor-pointer">Waiting</TabsTrigger>
          <TabsTrigger value="approved" className="cursor-pointer">Approved</TabsTrigger>
          <TabsTrigger value="rejected" className="cursor-pointer">Declined</TabsTrigger>
        </TabsList>
      </Tabs>
      <div className="pt-6"><RequestList status={status} /></div>
    </div>
  );
}