import { v } from "convex/values";
import { paginationOptsValidator } from "convex/server";
import { query } from "./_generated/server";
import type { QueryCtx } from "./_generated/server";
import { isBusiness } from "./lib/auth";

// View-only handover for a business's client. The code is the only credential,
// and it stops working once the host turns the link off or the business loses approval.
async function eventForCode(ctx: QueryCtx, code: string) {
  if (code.length < 16) return null;
  const event = await ctx.db
    .query("events")
    .withIndex("by_clientViewCode", (q) => q.eq("clientViewCode", code))
    .unique();
  if (!event) return null;
  const owner = await ctx.db.get("users", event.hostId);
  if (!isBusiness(owner)) return null;
  return { event, businessName: owner?.businessName ?? owner?.name ?? "Your planner" };
}

const emptyPage = { page: [], isDone: true, continueCursor: "" };

export const get = query({
  args: { code: v.string() },
  handler: async (ctx, { code }) => {
    const found = await eventForCode(ctx, code);
    if (!found) return null;
    const { event, businessName } = found;
    const rsvps = await ctx.db
      .query("rsvps")
      .withIndex("by_event", (q) => q.eq("eventId", event._id))
      .order("desc")
      .take(1000);
    return {
      businessName,
      event: {
        title: event.title,
        hosts: event.hosts,
        eventType: event.eventType,
        date: event.date,
        time: event.time,
        venue: event.venue,
        coverImageUrl: event.coverImageUrl,
        rsvpCount: event.rsvpCount,
        attendingCount: event.attendingCount,
      },
      rsvps: rsvps.map((r) => ({
        _id: r._id,
        name: r.name,
        attending: r.attending,
        guestCount: r.guestCount,
        dietaryNotes: r.dietaryNotes,
        message: r.message,
        table: r.table,
        checkedIn: r.checkedIn,
      })),
    };
  },
});

export const listMedia = query({
  args: { code: v.string(), paginationOpts: paginationOptsValidator },
  handler: async (ctx, { code, paginationOpts }) => {
    const found = await eventForCode(ctx, code);
    if (!found) return emptyPage;
    const result = await ctx.db
      .query("media")
      .withIndex("by_event", (q) => q.eq("eventId", found.event._id))
      .order("desc")
      .paginate(paginationOpts);
    return {
      ...result,
      page: await Promise.all(
        result.page.map(async (m) => ({
          _id: m._id,
          kind: m.kind,
          guestName: m.guestName,
          caption: m.caption,
          featured: m.featured,
          url: await ctx.storage.getUrl(m.storageId),
        })),
      ),
    };
  },
});

export const listMessages = query({
  args: { code: v.string(), paginationOpts: paginationOptsValidator },
  handler: async (ctx, { code, paginationOpts }) => {
    const found = await eventForCode(ctx, code);
    if (!found) return emptyPage;
    const result = await ctx.db
      .query("messages")
      .withIndex("by_event", (q) => q.eq("eventId", found.event._id))
      .order("desc")
      .paginate(paginationOpts);
    return {
      ...result,
      page: result.page.map((m) => ({ _id: m._id, _creationTime: m._creationTime, guestName: m.guestName, body: m.body })),
    };
  },
});
