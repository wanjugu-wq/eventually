import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { isBusiness, isTeamMemberOf, requireBusinessEvent, requireEventAccess, requireHostEvent, requireUser } from "./lib/auth";
import { hasGuestAccess } from "./lib/guestAccess";
import { isValidQrToken, QR_INTERVALS, randomCode } from "./lib/qr";

const eventFields = {
  title: v.string(),
  hosts: v.string(),
  eventType: v.string(),
  date: v.string(),
  time: v.optional(v.string()),
  venue: v.string(),
  welcomeMessage: v.optional(v.string()),
  coverImageUrl: v.optional(v.string()),
};

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 40);
}

export const create = mutation({
  args: { ...eventFields, forOwnerId: v.optional(v.id("users")) },
  handler: async (ctx, { forOwnerId, ...args }) => {
    const user = await requireUser(ctx);
    if (!args.title.trim() || !args.hosts.trim()) {
      throw new ConvexError({ code: "BAD_REQUEST", message: "Title and hosts are required" });
    }
    // Team members create events on behalf of the business they belong to
    let hostId = user._id;
    if (forOwnerId && forOwnerId !== user._id) {
      if (!(await isTeamMemberOf(ctx, forOwnerId, user._id))) {
        throw new ConvexError({ code: "FORBIDDEN", message: "You're not on this business's team" });
      }
      hostId = forOwnerId;
    }
    // Random suffix keeps links unguessable and unique
    const slug = `${slugify(args.hosts) || "event"}-${Math.random().toString(36).slice(2, 7)}`;
    return await ctx.db.insert("events", {
      ...args,
      hostId,
      slug,
      rsvpCount: 0,
      attendingCount: 0,
    });
  },
});

const clientFields = {
  clientName: v.optional(v.string()),
  clientPhone: v.optional(v.string()),
  clientEmail: v.optional(v.string()),
  clientNotes: v.optional(v.string()),
};

function cleanOptional(value: string | undefined, max: number): string | undefined {
  return value?.trim().slice(0, max) || undefined;
}

export const setClientDetails = mutation({
  args: { eventId: v.id("events"), ...clientFields },
  handler: async (ctx, { eventId, ...fields }) => {
    await requireBusinessEvent(ctx, eventId);
    const email = cleanOptional(fields.clientEmail, 120);
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new ConvexError({ code: "BAD_REQUEST", message: "Enter a valid client email" });
    }
    await ctx.db.patch("events", eventId, {
      clientName: cleanOptional(fields.clientName, 100),
      clientPhone: cleanOptional(fields.clientPhone, 40),
      clientEmail: email,
      clientNotes: cleanOptional(fields.clientNotes, 1000),
    });
    return null;
  },
});

// Turn the client's view-only link on (new code) or off
export const setClientView = mutation({
  args: { eventId: v.id("events"), enabled: v.boolean() },
  handler: async (ctx, { eventId, enabled }) => {
    await requireBusinessEvent(ctx, eventId);
    await ctx.db.patch("events", eventId, { clientViewCode: enabled ? randomCode(24) : undefined });
    return null;
  },
});

export const update = mutation({
  args: { eventId: v.id("events"), ...eventFields },
  handler: async (ctx, { eventId, ...fields }) => {
    await requireHostEvent(ctx, eventId);
    await ctx.db.patch("events", eventId, fields);
    return null;
  },
});

export const listMine = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    return await ctx.db
      .query("events")
      .withIndex("by_host", (q) => q.eq("hostId", user._id))
      .order("desc")
      .take(100);
  },
});

export const getForHost = query({
  args: { eventId: v.id("events") },
  handler: async (ctx, { eventId }) => {
    const { event, role } = await requireEventAccess(ctx, eventId);
    const owner = await ctx.db.get("users", event.hostId);
    return {
      ...event,
      viewerRole: role,
      isBusinessEvent: isBusiness(owner),
      businessName: owner?.businessName,
    };
  },
});

export const setQrMode = mutation({
  args: {
    eventId: v.id("events"),
    mode: v.union(v.literal("open"), v.literal("rotating")),
    intervalMinutes: v.number(),
  },
  handler: async (ctx, { eventId, mode, intervalMinutes }) => {
    const event = await requireHostEvent(ctx, eventId);
    if (!(QR_INTERVALS as readonly number[]).includes(intervalMinutes)) {
      throw new ConvexError({ code: "BAD_REQUEST", message: "Pick a valid rotation interval" });
    }
    await ctx.db.patch("events", eventId, {
      qrMode: mode,
      qrIntervalMinutes: intervalMinutes,
      qrSecret: event.qrSecret ?? randomCode(32),
      accessCode: event.accessCode ?? randomCode(),
    });
    return null;
  },
});

// New secret + pass: old QR codes stop working and every guest device must scan again
export const resetQrAccess = mutation({
  args: { eventId: v.id("events") },
  handler: async (ctx, { eventId }) => {
    await requireHostEvent(ctx, eventId);
    await ctx.db.patch("events", eventId, { qrSecret: randomCode(32), accessCode: randomCode() });
    return null;
  },
});

// Guest scanned a rotating QR: swap the short-lived token for a device pass
export const redeemQr = mutation({
  args: { slug: v.string(), token: v.string() },
  handler: async (ctx, { slug, token }) => {
    const event = await ctx.db
      .query("events")
      .withIndex("by_slug", (q) => q.eq("slug", slug))
      .unique();
    if (!event) throw new ConvexError({ code: "NOT_FOUND", message: "Event not found" });
    if (event.qrMode !== "rotating") return { pass: null };
    const valid =
      event.qrSecret !== undefined &&
      event.accessCode !== undefined &&
      (await isValidQrToken(event.qrSecret, event.qrIntervalMinutes ?? 5, token.slice(0, 32)));
    if (!valid) {
      throw new ConvexError({ code: "FORBIDDEN", message: "This QR code has expired. Please scan the latest one at the venue." });
    }
    return { pass: event.accessCode };
  },
});

// Public guest view: only safe fields, and nothing beyond a lock notice without access
export const getBySlug = query({
  args: { slug: v.string(), pass: v.optional(v.string()) },
  handler: async (ctx, { slug, pass }) => {
    const event = await ctx.db
      .query("events")
      .withIndex("by_slug", (q) => q.eq("slug", slug))
      .unique();
    if (!event) return null;
    if (!hasGuestAccess(event, pass)) return { locked: true as const };
    return {
      locked: false as const,
      _id: event._id,
      title: event.title,
      hosts: event.hosts,
      eventType: event.eventType,
      date: event.date,
      time: event.time,
      venue: event.venue,
      welcomeMessage: event.welcomeMessage,
      coverImageUrl: event.coverImageUrl,
    };
  },
});
