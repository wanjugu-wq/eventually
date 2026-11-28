import { ConvexError, v } from "convex/values";
import { paginationOptsValidator } from "convex/server";
import { mutation, query } from "./_generated/server";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";
import { requireHostEvent } from "./lib/auth";
import { requireGuestEvent } from "./lib/guestAccess";
import { cleanGuestKey, cleanGuestName, MAX_VIDEO_BYTES, VIDEO_BOOK_PER_GUEST } from "./lib/limits";

async function countVideoBookUploads(ctx: QueryCtx, eventId: Id<"events">, guestKey: string) {
  const rows = await ctx.db
    .query("videoBookEntries")
    .withIndex("by_event_and_guestKey", (q) => q.eq("eventId", eventId).eq("guestKey", guestKey))
    .take(VIDEO_BOOK_PER_GUEST + 1);
  return rows.length;
}

async function withUrl(ctx: QueryCtx, entry: Doc<"videoBookEntries">) {
  return {
    _id: entry._id,
    _creationTime: entry._creationTime,
    guestName: entry.guestName,
    message: entry.message,
    duration: entry.duration,
    status: entry.status,
    url: await ctx.storage.getUrl(entry.storageId),
  };
}

// Guest: Check how many video book uploads this device has left
export const myQuota = query({
  args: { eventId: v.id("events"), pass: v.optional(v.string()), guestKey: v.string() },
  handler: async (ctx, { eventId, pass, guestKey }) => {
    await requireGuestEvent(ctx, eventId, pass);
    const used = await countVideoBookUploads(ctx, eventId, cleanGuestKey(guestKey));
    return { limit: VIDEO_BOOK_PER_GUEST, used: Math.min(used, VIDEO_BOOK_PER_GUEST) };
  },
});

// Guest: Generate upload URL (validates quota)
export const generateUploadUrl = mutation({
  args: { eventId: v.id("events"), pass: v.optional(v.string()), guestKey: v.string() },
  handler: async (ctx, { eventId, pass, guestKey }) => {
    await requireGuestEvent(ctx, eventId, pass);
    const cleanKey = cleanGuestKey(guestKey);

    if ((await countVideoBookUploads(ctx, eventId, cleanKey)) >= VIDEO_BOOK_PER_GUEST) {
      throw new ConvexError({
        code: "FORBIDDEN",
        message: `You've reached the ${VIDEO_BOOK_PER_GUEST} video book limit for this event`,
      });
    }

    return await ctx.storage.generateUploadUrl();
  },
});

async function rejectUpload(ctx: MutationCtx, storageId: Id<"_storage">, message: string): Promise<never> {
  await ctx.storage.delete(storageId);
  throw new ConvexError({ code: "BAD_REQUEST", message });
}

// Guest: Save video book entry after frontend uploads to the URL
export const save = mutation({
  args: {
    eventId: v.id("events"),
    pass: v.optional(v.string()),
    guestKey: v.string(),
    guestName: v.string(),
    message: v.optional(v.string()),
    duration: v.optional(v.number()),
    storageId: v.id("_storage"),
  },
  handler: async (ctx, args) => {
    await requireGuestEvent(ctx, args.eventId, args.pass);
    const guestKey = cleanGuestKey(args.guestKey);
    const guestName = cleanGuestName(args.guestName);

    const meta = await ctx.db.system.get("_storage", args.storageId);
    if (!meta) throw new ConvexError({ code: "NOT_FOUND", message: "Upload not found" });

    const type = meta.contentType ?? "";
    if (!type.startsWith("video/")) {
      return await rejectUpload(ctx, args.storageId, "Only video files can be added to the video book");
    }

    if (meta.size > MAX_VIDEO_BYTES) {
      return await rejectUpload(ctx, args.storageId, `That video is too large (max ${MAX_VIDEO_BYTES / 1024 / 1024} MB)`);
    }

    if ((await countVideoBookUploads(ctx, args.eventId, guestKey)) >= VIDEO_BOOK_PER_GUEST) {
      return await rejectUpload(
        ctx,
        args.storageId,
        `You've reached the ${VIDEO_BOOK_PER_GUEST} video book limit for this event`,
      );
    }

    return await ctx.db.insert("videoBookEntries", {
      eventId: args.eventId,
      storageId: args.storageId,
      guestKey,
      guestName,
      duration: args.duration,
      message: args.message?.trim().slice(0, 280) || undefined,
      status: "ready",
      createdAt: Date.now(),
    });
  },
});

// Public Gallery: View all video book entries for an event
export const listPublic = query({
  args: {
    eventId: v.id("events"),
    pass: v.optional(v.string()),
    guestKey: v.optional(v.string()),
    paginationOpts: paginationOptsValidator,
  },
  handler: async (ctx, { eventId, pass, guestKey, paginationOpts }) => {
    await requireGuestEvent(ctx, eventId, pass);
    const result = await ctx.db
      .query("videoBookEntries")
      .withIndex("by_event_and_status", (q) => q.eq("eventId", eventId).eq("status", "ready"))
      .order("desc")
      .paginate(paginationOpts);

    return {
      ...result,
      page: await Promise.all(
        result.page.map(async (entry) => ({
          ...(await withUrl(ctx, entry)),
          mine: Boolean(guestKey) && entry.guestKey === guestKey,
        })),
      ),
    };
  },
});

// Host View: Hosts can see all entries (including processing/failed)
export const listForHost = query({
  args: { eventId: v.id("events"), paginationOpts: paginationOptsValidator },
  handler: async (ctx, { eventId, paginationOpts }) => {
    await requireHostEvent(ctx, eventId);
    const result = await ctx.db
      .query("videoBookEntries")
      .withIndex("by_event", (q) => q.eq("eventId", eventId))
      .order("desc")
      .paginate(paginationOpts);

    return {
      ...result,
      page: await Promise.all(result.page.map((entry) => withUrl(ctx, entry))),
    };
  },
});

// Host View: Count entries for the dashboard stat card
export const countForHost = query({
  args: { eventId: v.id("events") },
  handler: async (ctx, { eventId }) => {
    await requireHostEvent(ctx, eventId);
    const rows = await ctx.db
      .query("videoBookEntries")
      .withIndex("by_event", (q) => q.eq("eventId", eventId))
      .take(1000);
    return rows.length;
  },
});

// Guest: Remove their own video book entry
export const removeMine = mutation({
  args: { entryId: v.id("videoBookEntries"), guestKey: v.string() },
  handler: async (ctx, { entryId, guestKey }) => {
    const entry = await ctx.db.get("videoBookEntries", entryId);
    if (!entry || entry.guestKey !== cleanGuestKey(guestKey)) {
      throw new ConvexError({ code: "FORBIDDEN", message: "You can only remove your own video book entries" });
    }
    await ctx.storage.delete(entry.storageId);
    await ctx.db.delete("videoBookEntries", entryId);
    return null;
  },
});