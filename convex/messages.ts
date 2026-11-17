import { ConvexError, v } from "convex/values";
import { paginationOptsValidator } from "convex/server";
import { mutation, query } from "./_generated/server";
import { requireHostEvent } from "./lib/auth";
import { requireGuestEvent } from "./lib/guestAccess";
import { MESSAGES_PER_GUEST, cleanGuestKey, cleanGuestName } from "./lib/limits";

const MAX_BODY = 2000;

export const send = mutation({
  args: {
    eventId: v.id("events"),
    pass: v.optional(v.string()),
    guestKey: v.string(),
    guestName: v.string(),
    body: v.string(),
  },
  handler: async (ctx, args) => {
    await requireGuestEvent(ctx, args.eventId, args.pass);
    const guestKey = cleanGuestKey(args.guestKey);
    const guestName = cleanGuestName(args.guestName);
    const body = args.body.trim();
    if (!body) throw new ConvexError({ code: "BAD_REQUEST", message: "Write a message first" });
    if (body.length > MAX_BODY) {
      throw new ConvexError({ code: "BAD_REQUEST", message: `Keep it under ${MAX_BODY} characters` });
    }
    const sent = await ctx.db
      .query("messages")
      .withIndex("by_event_and_guestKey", (q) => q.eq("eventId", args.eventId).eq("guestKey", guestKey))
      .take(MESSAGES_PER_GUEST);
    if (sent.length >= MESSAGES_PER_GUEST) {
      throw new ConvexError({ code: "FORBIDDEN", message: "You've sent the maximum number of messages" });
    }
    return await ctx.db.insert("messages", { eventId: args.eventId, guestKey, guestName, body });
  },
});

// Guest sees only what they sent from this device; messages are private to hosts
export const listMine = query({
  args: { eventId: v.id("events"), pass: v.optional(v.string()), guestKey: v.string() },
  handler: async (ctx, { eventId, pass, guestKey }) => {
    await requireGuestEvent(ctx, eventId, pass);
    const key = cleanGuestKey(guestKey);
    const rows = await ctx.db
      .query("messages")
      .withIndex("by_event_and_guestKey", (q) => q.eq("eventId", eventId).eq("guestKey", key))
      .order("desc")
      .take(MESSAGES_PER_GUEST);
    return rows.map((m) => ({ _id: m._id, _creationTime: m._creationTime, body: m.body }));
  },
});

export const listForHost = query({
  args: { eventId: v.id("events"), paginationOpts: paginationOptsValidator },
  handler: async (ctx, { eventId, paginationOpts }) => {
    await requireHostEvent(ctx, eventId);
    const result = await ctx.db
      .query("messages")
      .withIndex("by_event", (q) => q.eq("eventId", eventId))
      .order("desc")
      .paginate(paginationOpts);
    return {
      ...result,
      page: result.page.map((m) => ({ _id: m._id, _creationTime: m._creationTime, guestName: m.guestName, body: m.body })),
    };
  },
});

export const removeByHost = mutation({
  args: { messageId: v.id("messages") },
  handler: async (ctx, { messageId }) => {
    const message = await ctx.db.get("messages", messageId);
    if (!message) throw new ConvexError({ code: "NOT_FOUND", message: "Message not found" });
    await requireHostEvent(ctx, message.eventId);
    await ctx.db.delete("messages", messageId);
    return null;
  },
});
