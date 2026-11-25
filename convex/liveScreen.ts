import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireHostEvent } from "./lib/auth";

const MAX_PHOTOS = 80;
const MAX_MESSAGES = 30;

// Everything the venue screen needs in one reactive query, so new uploads appear instantly.
// Host-only. Returns null (instead of throwing) when the viewer has no access.
export const get = query({
  args: { eventId: v.id("events") },
  handler: async (ctx, { eventId }) => {
    let event;
    try {
      event = await requireHostEvent(ctx, eventId);
    } catch {
      return null;
    }

    const media = await ctx.db
      .query("media")
      .withIndex("by_event_and_kind", (q) => q.eq("eventId", eventId).eq("kind", "photo"))
      .order("desc")
      .take(MAX_PHOTOS);

    const photos = (
      await Promise.all(
        media.map(async (m) => ({
          _id: m._id,
          url: await ctx.storage.getUrl(m.storageId),
          guestName: m.guestName,
          caption: m.caption,
          featured: m.featured,
        })),
      )
    ).flatMap((p) => (p.url ? [{ ...p, url: p.url }] : []));

    // Guests were told messages are private, so they only reach the screen if the host opts in
    const showMessages = event.liveShowMessages === true;
    const messages = showMessages
      ? (
          await ctx.db
            .query("messages")
            .withIndex("by_event", (q) => q.eq("eventId", eventId))
            .order("desc")
            .take(MAX_MESSAGES)
        ).map((m) => ({ _id: m._id, guestName: m.guestName, body: m.body }))
      : [];

    return {
      event: {
        title: event.title,
        hosts: event.hosts,
        slug: event.slug,
        qrMode: event.qrMode,
        qrSecret: event.qrSecret,
        qrIntervalMinutes: event.qrIntervalMinutes,
        showMessages,
      },
      photos,
      messages,
    };
  },
});

export const setShowMessages = mutation({
  args: { eventId: v.id("events"), show: v.boolean() },
  handler: async (ctx, { eventId, show }) => {
    await requireHostEvent(ctx, eventId);
    await ctx.db.patch("events", eventId, { liveShowMessages: show });
    return null;
  },
});