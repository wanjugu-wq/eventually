import { Link } from "react-router-dom";
import { CalendarBlank, MapPin, User } from "@phosphor-icons/react";
import { formatEventDate } from "@/lib/format.ts";

export type EventCardData = {
  _id: string;
  eventType: string;
  hosts: string;
  date: string;
  venue: string;
  coverImageUrl?: string;
  attendingCount: number;
  rsvpCount: number;
  clientName?: string;
  businessName: string | null;
};

export default function EventCard({ e }: { e: EventCardData }) {
  return (
    <Link
      to={`/dashboard/events/${e._id}`}
      className="group flex cursor-pointer flex-col border border-border bg-card transition-all hover:-translate-y-1 hover:shadow-[0_20px_50px_rgba(0,0,0,0.10)]"
    >
      <div className="relative h-36 overflow-hidden bg-secondary">
        {e.coverImageUrl && <img src={e.coverImageUrl} alt="" className="h-full w-full object-cover" />}
        {e.businessName && (
          <span className="absolute top-3 left-3 rounded-full bg-background/90 px-3 py-1 text-[11px] uppercase tracking-[0.15em]">
            {e.businessName}
          </span>
        )}
      </div>
      <div className="p-5">
        <p className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">{e.eventType}</p>
        <h2 className="truncate pt-1 font-serif text-[30px] tracking-[-0.04em]">{e.hosts}</h2>
        {e.clientName && (
          <p className="flex items-center gap-1.5 truncate pt-1 text-[13px]"><User size={14} /> Client: {e.clientName}</p>
        )}
        <p className="flex items-center gap-1.5 pt-2 text-[13px] text-muted-foreground">
          <CalendarBlank size={14} /> {formatEventDate(e.date)}
        </p>
        <p className="flex items-center gap-1.5 truncate text-[13px] text-muted-foreground">
          <MapPin size={14} /> {e.venue}
        </p>
        <p className="pt-3 text-[13px]">{e.attendingCount} attending &middot; {e.rsvpCount} RSVPs</p>
      </div>
    </Link>
  );
}
