import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { isBusiness, requireBusinessOwner, requireUser } from "./lib/auth";
import { MAX_TEAM_MEMBERS } from "./lib/limits";
import { randomCode } from "./lib/qr";

export const getInvite = query({
  args: {},
  handler: async (ctx) => {
    const owner = await requireBusinessOwner(ctx);
    const invite = await ctx.db
      .query("teamInvites")
      .withIndex("by_owner", (q) => q.eq("ownerId", owner._id))
      .first();
    return invite ? { code: invite.code } : null;
  },
});

// One active invite link per business; regenerating revokes the old one
export const regenerateInvite = mutation({
  args: {},
  handler: async (ctx) => {
    const owner = await requireBusinessOwner(ctx);
    const old = await ctx.db
      .query("teamInvites")
      .withIndex("by_owner", (q) => q.eq("ownerId", owner._id))
      .take(10);
    for (const i of old) await ctx.db.delete("teamInvites", i._id);
    const code = randomCode(24);
    await ctx.db.insert("teamInvites", { ownerId: owner._id, code, createdAt: new Date().toISOString() });
    return code;
  },
});

export const listMembers = query({
  args: {},
  handler: async (ctx) => {
    const owner = await requireBusinessOwner(ctx);
    const rows = await ctx.db
      .query("teamMembers")
      .withIndex("by_owner_and_user", (q) => q.eq("ownerId", owner._id))
      .take(MAX_TEAM_MEMBERS);
    return await Promise.all(
      rows.map(async (m) => {
        const u = await ctx.db.get("users", m.userId);
        return { _id: m._id, name: u?.name, email: u?.email, joinedAt: m.joinedAt };
      }),
    );
  },
});

export const removeMember = mutation({
  args: { memberId: v.id("teamMembers") },
  handler: async (ctx, { memberId }) => {
    const owner = await requireBusinessOwner(ctx);
    const member = await ctx.db.get("teamMembers", memberId);
    if (!member || member.ownerId !== owner._id) {
      throw new ConvexError({ code: "NOT_FOUND", message: "Team member not found" });
    }
    await ctx.db.delete("teamMembers", memberId);
    return null;
  },
});

// Team members can leave a business on their own
export const leave = mutation({
  args: { ownerId: v.id("users") },
  handler: async (ctx, { ownerId }) => {
    const user = await requireUser(ctx);
    const member = await ctx.db
      .query("teamMembers")
      .withIndex("by_owner_and_user", (q) => q.eq("ownerId", ownerId).eq("userId", user._id))
      .unique();
    if (member) await ctx.db.delete("teamMembers", member._id);
    return null;
  },
});

export const previewInvite = query({
  args: { code: v.string() },
  handler: async (ctx, { code }) => {
    const invite = await ctx.db.query("teamInvites").withIndex("by_code", (q) => q.eq("code", code)).unique();
    if (!invite) return null;
    const owner = await ctx.db.get("users", invite.ownerId);
    if (!owner || !isBusiness(owner)) return null;
    return { businessName: owner.businessName ?? owner.name ?? "A business" };
  },
});

export const join = mutation({
  args: { code: v.string() },
  handler: async (ctx, { code }) => {
    const user = await requireUser(ctx);
    const invite = await ctx.db.query("teamInvites").withIndex("by_code", (q) => q.eq("code", code)).unique();
    if (!invite) throw new ConvexError({ code: "NOT_FOUND", message: "This invite link is no longer valid" });
    const owner = await ctx.db.get("users", invite.ownerId);
    if (!owner || !isBusiness(owner)) {
      throw new ConvexError({ code: "NOT_FOUND", message: "This invite link is no longer valid" });
    }
    if (owner._id === user._id) {
      throw new ConvexError({ code: "BAD_REQUEST", message: "You own this business already" });
    }
    const existing = await ctx.db
      .query("teamMembers")
      .withIndex("by_owner_and_user", (q) => q.eq("ownerId", owner._id).eq("userId", user._id))
      .unique();
    if (existing) return null;
    const count = await ctx.db
      .query("teamMembers")
      .withIndex("by_owner_and_user", (q) => q.eq("ownerId", owner._id))
      .take(MAX_TEAM_MEMBERS);
    if (count.length >= MAX_TEAM_MEMBERS) {
      throw new ConvexError({ code: "FORBIDDEN", message: "This team is full" });
    }
    await ctx.db.insert("teamMembers", { ownerId: owner._id, userId: user._id, joinedAt: new Date().toISOString() });
    return null;
  },
});
