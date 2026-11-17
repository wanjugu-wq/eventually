import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { MutationCtx } from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import { requireHostEvent } from "./lib/auth";
import { requireGuestEvent } from "./lib/guestAccess";

const giftType = v.union(
  v.literal("physical"),
  v.literal("group"),
  v.literal("voucher"),
  v.literal("service"),
  v.literal("cash"),
  v.literal("custom"),
);
const status = v.union(v.literal("pledged"), v.literal("confirmed"), v.literal("received"));
const giftFields = {
  name: v.string(),
  description: v.optional(v.string()),
  giftType,
  price: v.optional(v.number()),
  link: v.optional(v.string()),
  imageUrl: v.optional(v.string()),
};

const MAX_GIFTS = 300;

async function getGiftForHost(ctx: MutationCtx, giftId: Id<"gifts">) {
  const gift = await ctx.db.get("gifts", giftId);
  if (!gift) throw new ConvexError({ code: "NOT_FOUND", message: "Gift not found" });
  await requireHostEvent(ctx, gift.eventId);
  return gift;
}

function makeCode(): string {
  return Array.from({ length: 16 }, () => Math.floor(Math.random() * 36).toString(36)).join("");
}

// Public: guests see availability only, never who pledged
export const listPublic = query({
  args: { eventId: v.id("events"), pass: v.optional(v.string()) },
  handler: async (ctx, { eventId, pass }) => {
    await requireGuestEvent(ctx, eventId, pass);
    const gifts = await ctx.db.query("gifts").withIndex("by_event", (q) => q.eq("eventId", eventId)).take(MAX_GIFTS);
    return gifts.map((g) => ({
      _id: g._id,
      name: g.name,
      description: g.description,
      giftType: g.giftType,
      price: g.price,
      link: g.link,
      imageUrl: g.imageUrl,
      available: g.status === "available",
    }));
  },
});

export const listForHost = query({
  args: { eventId: v.id("events") },
  handler: async (ctx, { eventId }) => {
    await requireHostEvent(ctx, eventId);
    const gifts = await ctx.db.query("gifts").withIndex("by_event", (q) => q.eq("eventId", eventId)).take(MAX_GIFTS);
    return gifts.map(({ pledgeCode: _code, ...g }) => g);
  },
});

export const create = mutation({
  args: { eventId: v.id("events"), ...giftFields },
  handler: async (ctx, { eventId, ...fields }) => {
    await requireHostEvent(ctx, eventId);
    if (!fields.name.trim()) throw new ConvexError({ code: "BAD_REQUEST", message: "Gift needs a name" });
    return await ctx.db.insert("gifts", { eventId, ...fields, status: "available" });
  },
});

export const update = mutation({
  args: { giftId: v.id("gifts"), ...giftFields },
  handler: async (ctx, { giftId, ...fields }) => {
    await getGiftForHost(ctx, giftId);
    await ctx.db.patch("gifts", giftId, fields);
    return null;
  },
});

export const setStatus = mutation({
  args: { giftId: v.id("gifts"), status },
  handler: async (ctx, { giftId, status }) => {
    const gift = await getGiftForHost(ctx, giftId);
    if (gift.status === "available") {
      throw new ConvexError({ code: "BAD_REQUEST", message: "No one has pledged this gift yet" });
    }
    await ctx.db.patch("gifts", giftId, { status });
    return null;
  },
});

// Host frees a gift again (e.g. guest asked them directly)
export const release = mutation({
  args: { giftId: v.id("gifts") },
  handler: async (ctx, { giftId }) => {
    await getGiftForHost(ctx, giftId);
    await ctx.db.patch("gifts", giftId, {
      status: "available",
      gifterName: undefined,
      gifterContact: undefined,
      gifterNote: undefined,
      pledgeCode: undefined,
      pledgedAt: undefined,
    });
    return null;
  },
});

export const remove = mutation({
  args: { giftId: v.id("gifts") },
  handler: async (ctx, { giftId }) => {
    await getGiftForHost(ctx, giftId);
    await ctx.db.delete("gifts", giftId);
    return null;
  },
});

// Guest (no account): transactional, so two guests can't pledge the same gift
export const pledge = mutation({
  args: {
    giftId: v.id("gifts"),
    gifterName: v.string(),
    gifterContact: v.optional(v.string()),
    gifterNote: v.optional(v.string()),
    pass: v.optional(v.string()),
  },
  handler: async (ctx, { giftId, gifterName, gifterContact, gifterNote, pass }) => {
    const gift = await ctx.db.get("gifts", giftId);
    if (!gift) throw new ConvexError({ code: "NOT_FOUND", message: "Gift not found" });
    await requireGuestEvent(ctx, gift.eventId, pass);
    if (gift.status !== "available") {
      throw new ConvexError({ code: "CONFLICT", message: "Someone has already pledged this gift" });
    }
    const name = gifterName.trim().slice(0, 100);
    if (!name) throw new ConvexError({ code: "BAD_REQUEST", message: "Please enter your name" });
    const pledgeCode = makeCode();
    await ctx.db.patch("gifts", giftId, {
      status: "pledged",
      gifterName: name,
      gifterContact: gifterContact?.trim().slice(0, 100) || undefined,
      gifterNote: gifterNote?.trim().slice(0, 500) || undefined,
      pledgeCode,
      pledgedAt: new Date().toISOString(),
    });
    return { pledgeCode };
  },
});

export const returnPledge = mutation({
  args: { giftId: v.id("gifts"), pledgeCode: v.string() },
  handler: async (ctx, { giftId, pledgeCode }) => {
    const gift = await ctx.db.get("gifts", giftId);
    if (!gift || !gift.pledgeCode || gift.pledgeCode !== pledgeCode) {
      throw new ConvexError({ code: "FORBIDDEN", message: "This pledge can't be returned from this device" });
    }
    if (gift.status === "received") {
      throw new ConvexError({ code: "BAD_REQUEST", message: "The hosts already received this gift" });
    }
    await ctx.db.insert("giftAlerts", {
      eventId: gift.eventId,
      giftName: gift.name,
      gifterName: gift.gifterName ?? "A guest",
      createdAt: new Date().toISOString(),
      read: false,
    });
    await ctx.db.patch("gifts", giftId, {
      status: "available",
      gifterName: undefined,
      gifterContact: undefined,
      gifterNote: undefined,
      pledgeCode: undefined,
      pledgedAt: undefined,
    });
    return null;
  },
});

export const unreadAlerts = query({
  args: { eventId: v.id("events") },
  handler: async (ctx, { eventId }) => {
    await requireHostEvent(ctx, eventId);
    return await ctx.db
      .query("giftAlerts")
      .withIndex("by_event_and_read", (q) => q.eq("eventId", eventId).eq("read", false))
      .order("desc")
      .take(50);
  },
});

export const dismissAlerts = mutation({
  args: { eventId: v.id("events") },
  handler: async (ctx, { eventId }) => {
    await requireHostEvent(ctx, eventId);
    const alerts = await ctx.db
      .query("giftAlerts")
      .withIndex("by_event_and_read", (q) => q.eq("eventId", eventId).eq("read", false))
      .take(200);
    for (const a of alerts) await ctx.db.patch("giftAlerts", a._id, { read: true });
    return null;
  },
});
