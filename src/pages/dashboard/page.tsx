import { useMemo, useState } from "react";
import { useQuery } from "convex/react";
import { Link } from "react-router-dom";
import { CalendarBlank, MagnifyingGlass, Plus } from "@phosphor-icons/react";
import { api } from "@/convex/_generated/api.js";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { cn } from "@/lib/utils.ts";
import { useBusiness } from "@/hooks/use-business.ts";
import EventCard from "./_components/event-card.tsx";
import BusinessUpgradeCard from "./_components/business-upgrade-card.tsx";
import { filterEvents, summarize, todayLocal, type TimeFilter } from "./_lib/events.ts";

const TIME_OPTIONS: { value: TimeFilter; label: string }[] = [
  { value: "upcoming", label: "Upcoming" },
  { value: "past", label: "Past" },
  { value: "all", label: "All" },
];

export default function DashboardPage() {
  const events = useQuery(api.business.listManagedEvents, {});
  const { account, isBusiness } = useBusiness();
  const [search, setSearch] = useState("");
  const [time, setTime] = useState<TimeFilter>("all");
  const today = todayLocal();
  const showTools = isBusiness || (account?.teams.length ?? 0) > 0;

  const visible = useMemo(
    () => (events ? (showTools ? filterEvents(events, search, time, today) : events) : []),
    [events, showTools, search, time, today],
  );
  const stats = events ? summarize(events, today) : null;

  return (
    <div>
      <div className="flex flex-col gap-4 pb-10 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[12px] uppercase tracking-[0.22em] text-muted-foreground">
            {isBusiness ? account?.businessName ?? "Business" : "Your events"}
          </p>
          <h1 className="pt-2 font-serif text-[clamp(2.5rem,5vw,4rem)] leading-none tracking-[-0.05em]">
            {isBusiness ? "Client events" : "Dashboard"}
          </h1>
        </div>
        <Button asChild className="cursor-pointer rounded-full">
          <Link to="/dashboard/new"><Plus /> New event</Link>
        </Button>
      </div>

      {account && <BusinessUpgradeCard status={account.status} />}

      {showTools && stats && (
        <div className="mb-8 grid grid-cols-2 gap-px border border-border bg-border lg:grid-cols-4">
          {[
            { label: "Events", value: stats.total },
            { label: "Upcoming", value: stats.upcoming },
            { label: "Clients", value: stats.clients },
            { label: "Guests attending", value: stats.attending },
          ].map((s) => (
            <div key={s.label} className="bg-card p-5">
              <p className="font-serif text-[clamp(1.8rem,3vw,2.6rem)] leading-none tracking-[-0.04em]">{s.value}</p>
              <p className="pt-2 text-[12px] uppercase tracking-[0.15em] text-muted-foreground">{s.label}</p>
            </div>
          ))}
        </div>
      )}

      {showTools && (
        <div className="flex flex-col gap-3 pb-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-sm">
            <MagnifyingGlass className="absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground" size={16} />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search client, hosts or venue" className="pl-9" />
          </div>
          <div className="flex gap-2">
            {TIME_OPTIONS.map((o) => (
              <button
                key={o.value}
                type="button"
                onClick={() => setTime(o.value)}
                className={cn(
                  "cursor-pointer rounded-full border px-4 py-1.5 text-[13px] transition-colors",
                  time === o.value ? "border-foreground bg-foreground text-background" : "border-border bg-card hover:border-foreground",
                )}
              >
                {o.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {events === undefined ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-56" />)}
        </div>
      ) : events.length === 0 ? (
        <Empty className="border border-dashed border-border py-16">
          <EmptyHeader>
            <EmptyMedia variant="icon"><CalendarBlank /></EmptyMedia>
            <EmptyTitle>No events yet</EmptyTitle>
            <EmptyDescription>Create your first event to get a guest page and QR code.</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button asChild size="sm" className="cursor-pointer"><Link to="/dashboard/new">Create event</Link></Button>
          </EmptyContent>
        </Empty>
      ) : visible.length === 0 ? (
        <p className="border border-dashed border-border py-14 text-center text-muted-foreground">No events match your search.</p>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((e) => <EventCard key={e._id} e={e} />)}
        </div>
      )}
    </div>
  );
}
