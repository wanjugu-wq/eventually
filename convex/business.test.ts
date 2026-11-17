import { convexTest } from "convex-test";
import { describe, expect, it } from "vitest";
import { api } from "./_generated/api";
import schema from "./schema";
import { modules } from "./test.setup";
import { BUSINESS_UPLOADS_PER_GUEST, FREE_UPLOADS_PER_GUEST } from "./lib/limits";

const event = { title: "Wedding", hosts: "Maya & Tom", eventType: "Wedding", date: "2026-12-12", venue: "Nairobi" };
const GUEST = "guestkey-aaaaaaaaaaaaaaaa";

async function setup() {
  const t = convexTest(schema, modules);
  await t.run(async (ctx) => {
    await ctx.db.insert("users", { tokenIdentifier: "admin|0", role: "admin" });
    await ctx.db.insert("users", { tokenIdentifier: "biz|1", name: "Biz" });
    await ctx.db.insert("users", { tokenIdentifier: "helper|2", name: "Helper" });
    await ctx.db.insert("users", { tokenIdentifier: "stranger|3" });
  });
  const admin = t.withIdentity({ tokenIdentifier: "admin|0" });
  const biz = t.withIdentity({ tokenIdentifier: "biz|1" });
  const helper = t.withIdentity({ tokenIdentifier: "helper|2" });
  const stranger = t.withIdentity({ tokenIdentifier: "stranger|3" });
  const bizId = await t.run(async (ctx) =>
    (await ctx.db.query("users").withIndex("by_token", (q) => q.eq("tokenIdentifier", "biz|1")).unique())!._id,
  );
  return { t, admin, biz, helper, stranger, bizId };
}

async function approve(s: Awaited<ReturnType<typeof setup>>) {
  await s.biz.mutation(api.business.requestUpgrade, { businessName: "Savannah Events", businessPhone: "0712" });
  await s.admin.mutation(api.business.setStatus, { userId: s.bizId, status: "approved" });
}

describe("business approval", () => {
  it("only admins can approve, and approval unlocks business features", async () => {
    const s = await setup();
    const eventId = await s.biz.mutation(api.events.create, event);
    await expect(s.biz.mutation(api.events.setClientView, { eventId, enabled: true })).rejects.toThrow();
    await s.biz.mutation(api.business.requestUpgrade, { businessName: "Savannah Events", businessPhone: "0712" });
    await expect(s.biz.mutation(api.business.setStatus, { userId: s.bizId, status: "approved" })).rejects.toThrow();
    await expect(s.biz.query(api.business.listRequests, { status: "pending" })).rejects.toThrow();
    expect(await s.admin.query(api.business.listRequests, { status: "pending" })).toHaveLength(1);
    await s.admin.mutation(api.business.setStatus, { userId: s.bizId, status: "approved" });
    await s.biz.mutation(api.events.setClientView, { eventId, enabled: true });
  });

  it("raises the guest upload limit for business events", async () => {
    const s = await setup();
    const eventId = await s.biz.mutation(api.events.create, event);
    expect((await s.t.query(api.media.myQuota, { eventId, guestKey: GUEST })).limit).toBe(FREE_UPLOADS_PER_GUEST);
    await approve(s);
    expect((await s.t.query(api.media.myQuota, { eventId, guestKey: GUEST })).limit).toBe(BUSINESS_UPLOADS_PER_GUEST);
  });
});

describe("team members", () => {
  it("can manage the business's events only while joined and approved", async () => {
    const s = await setup();
    await approve(s);
    const eventId = await s.biz.mutation(api.events.create, event);
    await expect(s.helper.query(api.events.getForHost, { eventId })).rejects.toThrow();
    await expect(s.helper.mutation(api.events.create, { ...event, forOwnerId: s.bizId })).rejects.toThrow();

    const code = await s.biz.mutation(api.team.regenerateInvite, {});
    await s.helper.mutation(api.team.join, { code });
    expect((await s.helper.query(api.events.getForHost, { eventId })).viewerRole).toBe("team");
    const created = await s.helper.mutation(api.events.create, { ...event, forOwnerId: s.bizId });
    expect((await s.biz.query(api.events.getForHost, { eventId: created })).viewerRole).toBe("owner");
    expect(await s.helper.query(api.business.listManagedEvents, {})).toHaveLength(2);
    await expect(s.stranger.query(api.events.getForHost, { eventId })).rejects.toThrow();

    // Revoking the business removes team access
    await s.admin.mutation(api.business.setStatus, { userId: s.bizId, status: "rejected" });
    await expect(s.helper.query(api.events.getForHost, { eventId })).rejects.toThrow();
  });

  it("old invite links stop working after regenerating", async () => {
    const s = await setup();
    await approve(s);
    const old = await s.biz.mutation(api.team.regenerateInvite, {});
    await s.biz.mutation(api.team.regenerateInvite, {});
    await expect(s.helper.mutation(api.team.join, { code: old })).rejects.toThrow();
  });
});

describe("client view link", () => {
  it("is read-only, hides private data, and can be turned off", async () => {
    const s = await setup();
    await approve(s);
    const eventId = await s.biz.mutation(api.events.create, event);
    await s.biz.mutation(api.events.setClientDetails, { eventId, clientName: "Grace", clientNotes: "Deposit paid" });
    await s.biz.mutation(api.events.setClientView, { eventId, enabled: true });
    const code = (await s.biz.query(api.events.getForHost, { eventId })).clientViewCode!;

    const view = await s.t.query(api.clientView.get, { code });
    expect(view?.event.hosts).toBe("Maya & Tom");
    expect(JSON.stringify(view)).not.toContain("Deposit paid");
    expect(await s.t.query(api.clientView.get, { code: "wrong-code-wrong-code" })).toBeNull();

    await s.biz.mutation(api.events.setClientView, { eventId, enabled: false });
    expect(await s.t.query(api.clientView.get, { code })).toBeNull();
  });
});
