import { useMutation, useQuery } from "convex/react";
import { Link, useParams } from "react-router-dom";
import { toast } from "sonner";
import {
  ArrowLeft,
  Gift,
  UsersThree,
  VideoCamera,
  Wallet,
} from "@phosphor-icons/react";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs.tsx";
import { formatEventDate, formatKes, getErrorMessage } from "@/lib/format.ts";
import EventForm, { type EventFormValues } from "../_components/event-form.tsx";
import GuestList from "./_components/guest-list.tsx";
import ShareCard from "./_components/share-card.tsx";
import GiftManager from "./_components/gift-manager.tsx";
import GalleryManager from "./_components/gallery-manager.tsx";
import MessageInbox from "./_components/message-inbox.tsx";
import ClientPanel from "./_components/client-panel.tsx";
import LiveScreenPanel from "./_components/live-screen-panel.tsx";

const SOON = [{ icon: VideoCamera, label: "Videobook" }];

export default function EventDashboardPage() {
  const { eventId } = useParams();
  const id = eventId as Id<"events">;
  const event = useQuery(api.events.getForHost, { eventId: id });
  const update = useMutation(api.events.update);
  const gifts = useQuery(api.gifts.listForHost, { eventId: id });
  const alerts = useQuery(api.gifts.unreadAlerts, { eventId: id });

  if (event === undefined) {
    return <div className="space-y-4"><Skeleton className="h-28" /><Skeleton className="h-64" /></div>;
  }

  const stats = [
    { icon: Wallet, label: "Digital Wallet", value: formatKes(0) },
    { icon: VideoCamera, label: "Video Tributes", value: "0" },
    { icon: Gift, label: "Giftbook Entries", value: String(gifts?.filter((g) => g.status !== "available").length ?? 0) },
    { icon: UsersThree, label: "Guests attending", value: String(event.attendingCount) },
  ];

  const handleUpdate = async (v: EventFormValues) => {
    try {
      await update({
        eventId: id,
        ...v,
        time: v.time || undefined,
        welcomeMessage: v.welcomeMessage || undefined,
        coverImageUrl: v.coverImageUrl || undefined,
      });
      toast.success("Event saved");
    } catch (e) {
      toast.error(getErrorMessage(e, "Could not save"));
    }
  };

  return (
    <div>
      <Link to="/dashboard" className="flex items-center gap-1.5 text-[13px] text-muted-foreground hover:text-foreground">
        <ArrowLeft /> All events
      </Link>
      <div className="pt-4 pb-8">
        <h1 className="font-serif text-[clamp(2.75rem,6vw,5rem)] uppercase leading-[0.9] tracking-[-0.05em]">{event.hosts}</h1>
        <p className="pt-3 text-muted-foreground">{formatEventDate(event.date)}{event.time ? ` · ${event.time}` : ""} &middot; {event.venue}</p>
        {(event.clientName || event.viewerRole === "team") && (
          <p className="pt-1 text-[13px] text-muted-foreground">
            {event.clientName ? `Client: ${event.clientName}` : ""}
            {event.clientName && event.viewerRole === "team" ? " · " : ""}
            {event.viewerRole === "team" ? `Managed for ${event.businessName ?? "a business"}` : ""}
          </p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-px border border-border bg-border lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="bg-card p-5">
            <s.icon size={22} weight="light" className="text-muted-foreground" />
            <p className="pt-4 font-serif text-[clamp(1.6rem,3vw,2.4rem)] leading-none tracking-[-0.04em]">{s.value}</p>
            <p className="pt-2 text-[12px] uppercase tracking-[0.15em] text-muted-foreground">{s.label}</p>
          </div>
        ))}
      </div>

      <Tabs defaultValue="guests" className="pt-10">
        <TabsList className="w-full justify-start overflow-x-auto sm:w-auto">
          <TabsTrigger value="guests" className="cursor-pointer">Guests</TabsTrigger>
          <TabsTrigger value="share" className="cursor-pointer">QR &amp; invite</TabsTrigger>
          <TabsTrigger value="gifts" className="cursor-pointer">Giftbook{alerts && alerts.length > 0 ? ` (${alerts.length})` : ""}</TabsTrigger>
          <TabsTrigger value="gallery" className="cursor-pointer">Gallery</TabsTrigger>
          <TabsTrigger value="messages" className="cursor-pointer">Messages</TabsTrigger>
          <TabsTrigger value="live" className="cursor-pointer">Live Screen</TabsTrigger>
          {event.isBusinessEvent && <TabsTrigger value="client" className="cursor-pointer">Client</TabsTrigger>}
          <TabsTrigger value="details" className="cursor-pointer">Event details</TabsTrigger>
          {SOON.map((s) => (
            <button
              key={s.label}
              type="button"
              className="flex cursor-pointer items-center gap-1.5 px-3 text-sm text-muted-foreground"
              onClick={() => toast("Coming soon in a future milestone!")}
            >
              <s.icon size={14} /> {s.label}
            </button>
          ))}
        </TabsList>
        <TabsContent value="guests" className="pt-6">
          <p className="pb-4 text-[14px] text-muted-foreground">{event.rsvpCount} RSVPs &middot; {event.attendingCount} attending</p>
          <GuestList eventId={id} />
        </TabsContent>
        <TabsContent value="share" className="pt-6">
          <ShareCard event={event} />
        </TabsContent>
        <TabsContent value="gifts" className="pt-6">
          <GiftManager eventId={id} />
        </TabsContent>
        <TabsContent value="gallery" className="pt-6">
          <GalleryManager eventId={id} />
        </TabsContent>
        <TabsContent value="messages" className="pt-6">
          <MessageInbox eventId={id} />
        </TabsContent>
        <TabsContent value="live" className="pt-6">
          <LiveScreenPanel event={event} />
        </TabsContent>
        {event.isBusinessEvent && (
          <TabsContent value="client" className="pt-6">
            <ClientPanel key={event._id} event={event} />
          </TabsContent>
        )}
        <TabsContent value="details" className="max-w-2xl pt-6">
          <EventForm
            submitLabel="Save changes"
            onSubmit={handleUpdate}
            defaultValues={{
              hosts: event.hosts,
              title: event.title,
              eventType: event.eventType,
              date: event.date,
              time: event.time ?? "",
              venue: event.venue,
              welcomeMessage: event.welcomeMessage ?? "",
              coverImageUrl: event.coverImageUrl ?? "",
            }}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}