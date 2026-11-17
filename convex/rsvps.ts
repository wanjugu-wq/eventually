import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireHostEvent } from "./lib/auth";
import { requireGuestEvent } from "./lib/guestAccess";

const attendingV = v.union(v.literal("yes"), v.literal("no"), v.literal("maybe"));

// Guests submit without an account
export const submit = mutation({
  args: {
    eventId: v.id("events"),
    name: v.string(),
    email: v.optional(v.string()),
    phone: v.optional(v.string()),
    attending: attendingV,
    guestCount: v.number(),
    dietaryNotes: v.optional(v.string()),
    message: v.optional(v.string()),
    pass: v.optional(v.string()),
  },
  handler: async (ctx, { pass, ...args }) => {
    const event = await requireGuestEvent(ctx, args.eventId, pass);
    const name = args.name.trim();
    if (!name || name.length > 100) {
      throw new ConvexError({ code: "BAD_REQUEST", message: "Please enter your name" });
    }
    const guestCount = Math.max(1, Math.min(10, Math.floor(args.guestCount)));
    await ctx.db.insert("rsvps", { ...args, name, guestCount, checkedIn: false });
    await ctx.db.patch("events", event._id, {
      rsvpCount: event.rsvpCount + 1,
      attendingCount: event.attendingCount + (args.attending === "yes" ? guestCount : 0),
    });
    return null;
  },
});

export const listForHost = query({
  args: { eventId: v.id("events") },
  handler: async (ctx, { eventId }) => {
    await requireHostEvent(ctx, eventId);
    return await ctx.db
      .query("rsvps")
      .withIndex("by_event", (q) => q.eq("eventId", eventId))
      .order("desc")
      .take(1000);
  },
});

export const updateGuest = mutation({
  args: {
    rsvpId: v.id("rsvps"),
    table: v.optional(v.string()),
    checkedIn: v.optional(v.boolean()),
  },
  handler: async (ctx, { rsvpId, ...patch }) => {
    const rsvp = await ctx.db.get("rsvps", rsvpId);
    if (!rsvp) throw new ConvexError({ code: "NOT_FOUND", message: "Guest not found" });
    await requireHostEvent(ctx, rsvp.eventId);
    await ctx.db.patch("rsvps", rsvpId, patch);
    return null;
  },
});

export const remove = mutation({
  args: { rsvpId: v.id("rsvps") },
  handler: async (ctx, { rsvpId }) => {
    const rsvp = await ctx.db.get("rsvps", rsvpId);
    if (!rsvp) return null;
    const event = await requireHostEvent(ctx, rsvp.eventId);
    await ctx.db.delete("rsvps", rsvpId);
    await ctx.db.patch("events", event._id, {
      rsvpCount: Math.max(0, event.rsvpCount - 1),
      attendingCount: Math.max(
        0,
        event.attendingCount - (rsvp.attending === "yes" ? rsvp.guestCount : 0),
      ),
    });
    return null;
  },
});
