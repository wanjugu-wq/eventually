import { ConvexError } from "convex/values";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import type { Doc, Id } from "../_generated/dataModel";

export async function requireUser(ctx: QueryCtx | MutationCtx): Promise<Doc<"users">> {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) {
    throw new ConvexError({ code: "UNAUTHENTICATED", message: "Please sign in" });
  }
  const user = await ctx.db
    .query("users")
    .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
    .unique();
  if (!user) {
    throw new ConvexError({ code: "NOT_FOUND", message: "User not found" });
  }
  return user;
}

export async function requireAdmin(ctx: QueryCtx | MutationCtx): Promise<Doc<"users">> {
  const user = await requireUser(ctx);
  if (user.role !== "admin") throw new ConvexError({ code: "FORBIDDEN", message: "Admins only" });
  return user;
}

export function isBusiness(user: Doc<"users"> | null): boolean {
  return user?.businessStatus === "approved";
}

export async function requireBusinessOwner(ctx: QueryCtx | MutationCtx): Promise<Doc<"users">> {
  const user = await requireUser(ctx);
  if (!isBusiness(user)) {
    throw new ConvexError({ code: "FORBIDDEN", message: "This needs an approved business account" });
  }
  return user;
}

// Team access only counts while the owner's business account is still approved
export async function isTeamMemberOf(
  ctx: QueryCtx | MutationCtx,
  ownerId: Id<"users">,
  userId: Id<"users">,
): Promise<boolean> {
  const membership = await ctx.db
    .query("teamMembers")
    .withIndex("by_owner_and_user", (q) => q.eq("ownerId", ownerId).eq("userId", userId))
    .unique();
  if (!membership) return false;
  return isBusiness(await ctx.db.get("users", ownerId));
}

export type HostAccess = { event: Doc<"events">; user: Doc<"users">; role: "owner" | "team" };

export async function requireEventAccess(
  ctx: QueryCtx | MutationCtx,
  eventId: Id<"events">,
): Promise<HostAccess> {
  const user = await requireUser(ctx);
  const event = await ctx.db.get("events", eventId);
  if (!event) throw new ConvexError({ code: "NOT_FOUND", message: "Event not found" });
  if (event.hostId === user._id) return { event, user, role: "owner" };
  if (await isTeamMemberOf(ctx, event.hostId, user._id)) return { event, user, role: "team" };
  throw new ConvexError({ code: "FORBIDDEN", message: "Not your event" });
}

// Hosts and their business team members can manage an event
export async function requireHostEvent(
  ctx: QueryCtx | MutationCtx,
  eventId: Id<"events">,
): Promise<Doc<"events">> {
  return (await requireEventAccess(ctx, eventId)).event;
}

// Business-only event features (client details, handover link)
export async function requireBusinessEvent(
  ctx: QueryCtx | MutationCtx,
  eventId: Id<"events">,
): Promise<Doc<"events">> {
  const { event } = await requireEventAccess(ctx, eventId);
  if (!isBusiness(await ctx.db.get("users", event.hostId))) {
    throw new ConvexError({ code: "FORBIDDEN", message: "This needs an approved business account" });
  }
  return event;
}
