import { format } from "date-fns";
import type { EventCardData } from "../_components/event-card.tsx";

export type TimeFilter = "all" | "upcoming" | "past";

// Event dates are local calendar days, so compare against today's local YYYY-MM-DD
export function todayLocal(): string {
  return format(new Date(), "yyyy-MM-dd");
}

export function filterEvents<T extends EventCardData & { title: string; clientEmail?: string }>(
  events: T[],
  search: string,
  time: TimeFilter,
  today: string,
): T[] {
  const q = search.trim().toLowerCase();
  return events
    .filter((e) => (time === "upcoming" ? e.date >= today : time === "past" ? e.date < today : true))
    .filter((e) =>
      !q
        ? true
        : [e.hosts, e.title, e.venue, e.clientName, e.clientEmail, e.businessName]
            .some((f) => f?.toLowerCase().includes(q)),
    )
    .sort((a, b) => (time === "past" ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date)));
}

export function summarize(events: EventCardData[], today: string) {
  return {
    total: events.length,
    upcoming: events.filter((e) => e.date >= today).length,
    clients: new Set(events.map((e) => e.clientName?.trim().toLowerCase()).filter(Boolean)).size,
    attending: events.reduce((sum, e) => sum + e.attendingCount, 0),
  };
}
