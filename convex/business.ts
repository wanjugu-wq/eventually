import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { QueryCtx } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";
import { isBusiness, isTeamMemberOf, requireAdmin, requireUser } from "./lib/auth";

const MAX_EVENTS = 200;

function businessSummary(user: Doc<"users">) {
  return {
    status: user.businessStatus ?? null,
    businessName: user.businessName,
    businessPhone: user.businessPhone,
    isAdmin: user.role === "admin",
  };
}

// Current host's account type, admin flag, and the businesses they help as a team member
export const getMine = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    const memberships = await ctx.db
      .query("teamMembers")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .take(20);
    const teams = [];
    for (const m of memberships) {
      const owner = await ctx.db.get("users", m.ownerId);
      if (owner && isBusiness(owner)) teams.push({ ownerId: owner._id, businessName: owner.businessName ?? owner.name ?? "Business" });
    }
    return { ...businessSummary(user), teams };
  },
});

export const requestUpgrade = mutation({
  args: { businessName: v.string(), businessPhone: v.string() },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    if (user.businessStatus === "approved") {
      throw new ConvexError({ code: "CONFLICT", message: "You already have a business account" });
    }
    const businessName = args.businessName.trim().slice(0, 80);
    const businessPhone = args.businessPhone.trim().slice(0, 40);
    if (!businessName) throw new ConvexError({ code: "BAD_REQUEST", message: "Enter your business name" });
    if (!businessPhone) throw new ConvexError({ code: "BAD_REQUEST", message: "Enter a phone number we can reach you on" });
    await ctx.db.patch("users", user._id, {
      businessStatus: "pending",
      businessName,
      businessPhone,
      businessRequestedAt: new Date().toISOString(),
    });
    return null;
  },
});

export const updateProfile = mutation({
  args: { businessName: v.string(), businessPhone: v.string() },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    if (!isBusiness(user)) throw new ConvexError({ code: "FORBIDDEN", message: "This needs an approved business account" });
    const businessName = args.businessName.trim().slice(0, 80);
    if (!businessName) throw new ConvexError({ code: "BAD_REQUEST", message: "Enter your business name" });
    await ctx.db.patch("users", user._id, { businessName, businessPhone: args.businessPhone.trim().slice(0, 40) });
    return null;
  },
});

async function eventsFor(ctx: QueryCtx, hostId: Doc<"users">["_id"]) {
  return await ctx.db
    .query("events")
    .withIndex("by_host", (q) => q.eq("hostId", hostId))
    .order("desc")
    .take(MAX_EVENTS);
}

// All events this person can manage: their own plus any business they're a team member of
export const listManagedEvents = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    const own = (await eventsFor(ctx, user._id)).map((e) => ({ ...e, businessName: null as string | null }));
    const memberships = await ctx.db
      .query("teamMembers")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .take(20);
    const shared = [];
    for (const m of memberships) {
      if (!(await isTeamMemberOf(ctx, m.ownerId, user._id))) continue;
      const owner = await ctx.db.get("users", m.ownerId);
      const name = owner?.businessName ?? owner?.name ?? "Business";
      for (const e of await eventsFor(ctx, m.ownerId)) shared.push({ ...e, businessName: name });
    }
    return [...own, ...shared].map(({ qrSecret: _s, accessCode: _a, clientViewCode: _c, ...e }) => e);
  },
});

// Admin: business requests by status
export const listRequests = query({
  args: { status: v.union(v.literal("pending"), v.literal("approved"), v.literal("rejected")) },
  handler: async (ctx, { status }) => {
    await requireAdmin(ctx);
    const users = await ctx.db
      .query("users")
      .withIndex("by_businessStatus", (q) => q.eq("businessStatus", status))
      .take(200);
    return users.map((u) => ({
      _id: u._id,
      name: u.name,
      email: u.email,
      businessName: u.businessName,
      businessPhone: u.businessPhone,
      businessRequestedAt: u.businessRequestedAt,
    }));
  },
});

export const setStatus = mutation({
  args: {
    userId: v.id("users"),
    status: v.union(v.literal("approved"), v.literal("rejected")),
  },
  handler: async (ctx, { userId, status }) => {
    await requireAdmin(ctx);
    const target = await ctx.db.get("users", userId);
    if (!target) throw new ConvexError({ code: "NOT_FOUND", message: "User not found" });
    await ctx.db.patch("users", userId, { businessStatus: status });
    return null;
  },
});
