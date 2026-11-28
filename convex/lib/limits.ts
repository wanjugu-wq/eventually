import { ConvexError } from "convex/values";
import type { Doc } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { isBusiness } from "./auth";

export const FREE_UPLOADS_PER_GUEST = 15;
export const BUSINESS_UPLOADS_PER_GUEST = 30;
export const VIDEO_BOOK_PER_GUEST = 3;
export const MESSAGES_PER_GUEST = 20;
export const MAX_PHOTO_BYTES = 20 * 1024 * 1024;
export const MAX_VIDEO_BYTES = 200 * 1024 * 1024;
export const MAX_TEAM_MEMBERS = 20;

// Events hosted by an approved business get the higher allowance
export async function uploadLimitFor(ctx: QueryCtx | MutationCtx, event: Doc<"events">): Promise<number> {
  const host = await ctx.db.get("users", event.hostId);
  return isBusiness(host) ? BUSINESS_UPLOADS_PER_GUEST : FREE_UPLOADS_PER_GUEST;
}

export function cleanGuestKey(guestKey: string): string {
  const key = guestKey.trim();
  if (key.length < 16 || key.length > 64) {
    throw new ConvexError({ code: "BAD_REQUEST", message: "Invalid device. Please refresh the page." });
  }
  return key;
}

export function cleanGuestName(name: string): string {
  const clean = name.trim().slice(0, 80);
  if (!clean) throw new ConvexError({ code: "BAD_REQUEST", message: "Please enter your name" });
  return clean;
}