import { ConvexError, v } from "convex/values";
import { paginationOptsValidator } from "convex/server";
import { mutation, query } from "./_generated/server";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";
import { requireHostEvent } from "./lib/auth";
import { requireGuestEvent } from "./lib/guestAccess";
import {
  MAX_PHOTO_BYTES,
  MAX_VIDEO_BYTES,
  cleanGuestKey,
  cleanGuestName,
  uploadLimitFor,
} from "./lib/limits";

const kindFilter = v.union(v.literal("all"), v.literal("photo"), v.literal("video"), v.literal("featured"));

async function countGuestUploads(ctx: QueryCtx, eventId: Id<"events">, guestKey: string, limit: number) {
  const rows = await ctx.db
    .query("media")
    .withIndex("by_event_and_guestKey", (q) => q.eq("eventId", eventId).eq("guestKey", guestKey))
    .take(limit + 1);
  return rows.length;
}

function filteredQuery(ctx: QueryCtx, eventId: Id<"events">, filter: "all" | "photo" | "video" | "featured") {
  if (filter === "featured") {
    return ctx.db.query("media").withIndex("by_event_and_featured", (q) => q.eq("eventId", eventId).eq("featured", true));
  }
  if (filter === "all") {
    return ctx.db.query("media").withIndex("by_event", (q) => q.eq("eventId", eventId));
  }
  return ctx.db.query("media").withIndex("by_event_and_kind", (q) => q.eq("eventId", eventId).eq("kind", filter));
}

async function withUrl(ctx: QueryCtx, m: Doc<"media">) {
  return {
    _id: m._id,
    _creationTime: m._creationTime,
    kind: m.kind,
    guestName: m.guestName,
    caption: m.caption,
    featured: m.featured,
    url: await ctx.storage.getUrl(m.storageId),
  };
}

// Guest: how many uploads this device has left
export const myQuota = query({
  args: { eventId: v.id("events"), pass: v.optional(v.string()), guestKey: v.string() },
  handler: async (ctx, { eventId, pass, guestKey }) => {
    const event = await requireGuestEvent(ctx, eventId, pass);
    const limit = await uploadLimitFor(ctx, event);
    const used = await countGuestUploads(ctx, eventId, cleanGuestKey(guestKey), limit);
    return { limit, used: Math.min(used, limit) };
  },
});

export const generateUploadUrl = mutation({
  args: { eventId: v.id("events"), pass: v.optional(v.string()), guestKey: v.string() },
  handler: async (ctx, { eventId, pass, guestKey }) => {
    const event = await requireGuestEvent(ctx, eventId, pass);
    const limit = await uploadLimitFor(ctx, event);
    if ((await countGuestUploads(ctx, eventId, cleanGuestKey(guestKey), limit)) >= limit) {
      throw new ConvexError({ code: "FORBIDDEN", message: `You've reached the ${limit} upload limit for this event` });
    }
    return await ctx.storage.generateUploadUrl();
  },
});

async function rejectUpload(ctx: MutationCtx, storageId: Id<"_storage">, message: string): Promise<never> {
  await ctx.storage.delete(storageId);
  throw new ConvexError({ code: "BAD_REQUEST", message });
}

export const save = mutation({
  args: {
    eventId: v.id("events"),
    pass: v.optional(v.string()),
    guestKey: v.string(),
    guestName: v.string(),
    caption: v.optional(v.string()),
    storageId: v.id("_storage"),
  },
  handler: async (ctx, args) => {
    const event = await requireGuestEvent(ctx, args.eventId, args.pass);
    const guestKey = cleanGuestKey(args.guestKey);
    const guestName = cleanGuestName(args.guestName);
    const meta = await ctx.db.system.get("_storage", args.storageId);
    if (!meta) throw new ConvexError({ code: "NOT_FOUND", message: "Upload not found" });

    // Trust the stored content type, not the client
    const type = meta.contentType ?? "";
    const kind = type.startsWith("image/") ? "photo" : type.startsWith("video/") ? "video" : null;
    if (!kind) return await rejectUpload(ctx, args.storageId, "Only photos and videos can be shared");
    const maxBytes = kind === "photo" ? MAX_PHOTO_BYTES : MAX_VIDEO_BYTES;
    if (meta.size > maxBytes) {
      return await rejectUpload(ctx, args.storageId, `That ${kind} is too large (max ${maxBytes / 1024 / 1024} MB)`);
    }
    const limit = await uploadLimitFor(ctx, event);
    if ((await countGuestUploads(ctx, args.eventId, guestKey, limit)) >= limit) {
      return await rejectUpload(ctx, args.storageId, `You've reached the ${limit} upload limit for this event`);
    }

    return await ctx.db.insert("media", {
      eventId: args.eventId,
      storageId: args.storageId,
      kind,
      guestKey,
      guestName,
      caption: args.caption?.trim().slice(0, 140) || undefined,
      featured: false,
    });
  },
});

// Guest gallery: shared with everyone who can open the event
export const listPublic = query({
  args: {
    eventId: v.id("events"),
    pass: v.optional(v.string()),
    guestKey: v.optional(v.string()),
    filter: kindFilter,
    paginationOpts: paginationOptsValidator,
  },
  handler: async (ctx, { eventId, pass, guestKey, filter, paginationOpts }) => {
    await requireGuestEvent(ctx, eventId, pass);
    const result = await filteredQuery(ctx, eventId, filter).order("desc").paginate(paginationOpts);
    return {
      ...result,
      page: await Promise.all(
        result.page.map(async (m) => ({ ...(await withUrl(ctx, m)), mine: Boolean(guestKey) && m.guestKey === guestKey })),
      ),
    };
  },
});

export const listForHost = query({
  args: { eventId: v.id("events"), filter: kindFilter, paginationOpts: paginationOptsValidator },
  handler: async (ctx, { eventId, filter, paginationOpts }) => {
    await requireHostEvent(ctx, eventId);
    const result = await filteredQuery(ctx, eventId, filter).order("desc").paginate(paginationOpts);
    return { ...result, page: await Promise.all(result.page.map((m) => withUrl(ctx, m))) };
  },
});

export const setFeatured = mutation({
  args: { mediaId: v.id("media"), featured: v.boolean() },
  handler: async (ctx, { mediaId, featured }) => {
    const media = await ctx.db.get("media", mediaId);
    if (!media) throw new ConvexError({ code: "NOT_FOUND", message: "Photo not found" });
    await requireHostEvent(ctx, media.eventId);
    await ctx.db.patch("media", mediaId, { featured });
    return null;
  },
});

async function deleteMedia(ctx: MutationCtx, media: Doc<"media">) {
  await ctx.storage.delete(media.storageId);
  await ctx.db.delete("media", media._id);
}

export const removeByHost = mutation({
  args: { mediaId: v.id("media") },
  handler: async (ctx, { mediaId }) => {
    const media = await ctx.db.get("media", mediaId);
    if (!media) throw new ConvexError({ code: "NOT_FOUND", message: "Photo not found" });
    await requireHostEvent(ctx, media.eventId);
    await deleteMedia(ctx, media);
    return null;
  },
});

// Guests can take back their own uploads from the device that shared them
export const removeMine = mutation({
  args: { mediaId: v.id("media"), guestKey: v.string() },
  handler: async (ctx, { mediaId, guestKey }) => {
    const media = await ctx.db.get("media", mediaId);
    if (!media || media.guestKey !== cleanGuestKey(guestKey)) {
      throw new ConvexError({ code: "FORBIDDEN", message: "You can only remove your own uploads" });
    }
    await deleteMedia(ctx, media);
    return null;
  },
});
