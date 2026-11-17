import { useState } from "react";
import { usePaginatedQuery, useQuery } from "convex/react";
import { useParams } from "react-router-dom";
import { format } from "date-fns";
import { CalendarBlank, ChatCircleText, Images, LockSimple, MapPin, UsersThree } from "@phosphor-icons/react";
import { api } from "@/convex/_generated/api.js";
import Logo from "@/components/logo.tsx";
import { Badge } from "@/components/ui/badge.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs.tsx";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import MediaTile, { type MediaItem } from "@/components/media-tile.tsx";
import MediaViewer from "@/components/media-viewer.tsx";
import { formatEventDate } from "@/lib/format.ts";

const PAGE = 30;
const ATTENDING_LABEL = { yes: "Attending", no: "Declined", maybe: "Maybe" } as const;

function EmptyBlock({ icon, title }: { icon: React.ReactNode; title: string }) {
  return (
    <Empty className="border border-dashed border-border py-12">
      <EmptyHeader>
        <EmptyMedia variant="icon">{icon}</EmptyMedia>
        <EmptyTitle>{title}</EmptyTitle>
        <EmptyDescription>Check back closer to the day.</EmptyDescription>
      </EmptyHeader>
    </Empty>
  );
}

function LoadMore({ status, onMore }: { status: string; onMore: () => void }) {
  if (status !== "CanLoadMore" && status !== "LoadingMore") return null;
  return (
    <div className="flex justify-center pt-6">
      <Button variant="secondary" className="cursor-pointer rounded-full" disabled={status === "LoadingMore"} onClick={onMore}>Load more</Button>
    </div>
  );
}

function ClientGallery({ code }: { code: string }) {
  const [open, setOpen] = useState<MediaItem | null>(null);
  const { results, status, loadMore } = usePaginatedQuery(api.clientView.listMedia, { code }, { initialNumItems: PAGE });
  if (status === "LoadingFirstPage") {
    return <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="aspect-square" />)}</div>;
  }
  if (status === "Exhausted" && results.length === 0) return <EmptyBlock icon={<Images />} title="No photos or videos yet" />;
  return (
    <>
      <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-4">
        {results.map((m, i) => <MediaTile key={m._id} item={m} index={i} onOpen={() => setOpen(m)} />)}
      </div>
      <LoadMore status={status} onMore={() => loadMore(PAGE)} />
      <MediaViewer item={open} onClose={() => setOpen(null)} />
    </>
  );
}

function ClientMessages({ code }: { code: string }) {
  const { results, status, loadMore } = usePaginatedQuery(api.clientView.listMessages, { code }, { initialNumItems: PAGE });
  if (status === "LoadingFirstPage") {
    return <div className="grid gap-4 md:grid-cols-2">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-32" />)}</div>;
  }
  if (status === "Exhausted" && results.length === 0) return <EmptyBlock icon={<ChatCircleText />} title="No messages yet" />;
  return (
    <>
      <div className="grid gap-4 md:grid-cols-2">
        {results.map((m) => (
          <article key={m._id} className="flex flex-col justify-between gap-4 border border-border bg-card p-6">
            <p className="whitespace-pre-wrap break-words font-mono text-[22px] leading-snug">{m.body}</p>
            <div>
              <p className="font-serif text-[20px] tracking-[-0.03em]">{m.guestName}</p>
              <p className="text-[12px] text-muted-foreground">{format(m._creationTime, "d MMM yyyy, HH:mm")}</p>
            </div>
          </article>
        ))}
      </div>
      <LoadMore status={status} onMore={() => loadMore(PAGE)} />
    </>
  );
}

export default function ClientViewPage() {
  const { code = "" } = useParams();
  const data = useQuery(api.clientView.get, { code });

  if (data === undefined) {
    return <div className="mx-auto max-w-5xl space-y-4 p-6"><Skeleton className="h-48" /><Skeleton className="h-72" /></div>;
  }
  if (data === null) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center p-6 text-center">
        <Logo />
        <LockSimple size={52} weight="light" className="mt-12" />
        <p className="pt-6 font-serif text-[40px] leading-none tracking-[-0.04em]">Link not active</p>
        <p className="pt-3 text-muted-foreground">Ask your event planner for a new link.</p>
      </div>
    );
  }
  const { event, rsvps, businessName } = data;

  return (
    <div className="min-h-screen bg-background">
      <section className="relative overflow-hidden bg-[#242321] text-[#f9f8f5]">
        {event.coverImageUrl && <img src={event.coverImageUrl} alt="" className="absolute inset-0 h-full w-full object-cover opacity-40" />}
        <div className="relative mx-auto max-w-5xl px-6 pt-8 pb-14">
          <div className="flex items-center justify-between gap-4">
            <p className="font-serif text-[22px] tracking-[-0.05em] opacity-80">eventually.</p>
            <span className="rounded-full border border-white/30 px-3 py-1 text-[11px] uppercase tracking-[0.18em]">View only</span>
          </div>
          <p className="pt-12 text-[12px] uppercase tracking-[0.25em] opacity-80">Prepared by {businessName}</p>
          <h1 className="pt-3 font-serif text-[clamp(2.8rem,8vw,5.5rem)] leading-[0.88] tracking-[-0.055em] text-balance">{event.hosts}</h1>
          <div className="flex flex-col gap-2 pt-6 text-[14px] opacity-90 sm:flex-row sm:gap-6">
            <span className="flex items-center gap-1.5"><CalendarBlank /> {formatEventDate(event.date)}{event.time ? ` · ${event.time}` : ""}</span>
            <span className="flex items-center gap-1.5"><MapPin /> {event.venue}</span>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-5xl px-6 py-10">
        <div className="grid grid-cols-2 gap-px border border-border bg-border">
          <div className="bg-card p-5"><p className="font-serif text-[2.4rem] leading-none tracking-[-0.04em]">{event.attendingCount}</p><p className="pt-2 text-[12px] uppercase tracking-[0.15em] text-muted-foreground">Guests attending</p></div>
          <div className="bg-card p-5"><p className="font-serif text-[2.4rem] leading-none tracking-[-0.04em]">{event.rsvpCount}</p><p className="pt-2 text-[12px] uppercase tracking-[0.15em] text-muted-foreground">RSVPs</p></div>
        </div>

        <Tabs defaultValue="guests" className="pt-10">
          <TabsList>
            <TabsTrigger value="guests" className="cursor-pointer">Guests</TabsTrigger>
            <TabsTrigger value="gallery" className="cursor-pointer">Gallery</TabsTrigger>
            <TabsTrigger value="messages" className="cursor-pointer">Messages</TabsTrigger>
          </TabsList>
          <TabsContent value="guests" className="pt-6">
            {rsvps.length === 0 ? (
              <EmptyBlock icon={<UsersThree />} title="No RSVPs yet" />
            ) : (
              <div className="divide-y divide-border border border-border bg-card">
                {rsvps.map((g) => (
                  <div key={g._id} className="grid gap-2 p-4 md:grid-cols-[1.5fr_120px_100px_90px] md:items-center">
                    <div className="min-w-0">
                      <p className="truncate font-medium">{g.name} {g.guestCount > 1 && <span className="text-muted-foreground">+{g.guestCount - 1}</span>}</p>
                      {(g.dietaryNotes || g.message) && (
                        <p className="truncate font-mono text-[17px] text-muted-foreground">{g.dietaryNotes ? `Diet: ${g.dietaryNotes}. ` : ""}{g.message}</p>
                      )}
                    </div>
                    <div><Badge variant={g.attending === "yes" ? "default" : "secondary"}>{ATTENDING_LABEL[g.attending]}</Badge></div>
                    <p className="text-[13px] text-muted-foreground">{g.table ? `Table ${g.table}` : "No table"}</p>
                    <p className="text-[13px]">{g.checkedIn ? "Arrived" : ""}</p>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>
          <TabsContent value="gallery" className="pt-6"><ClientGallery code={code} /></TabsContent>
          <TabsContent value="messages" className="pt-6"><ClientMessages code={code} /></TabsContent>
        </Tabs>
      </div>
      <p className="pb-10 text-center text-[12px] text-muted-foreground">Made with eventually.</p>
    </div>
  );
}
