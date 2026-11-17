import { convexTest } from "convex-test";
import { describe, expect, it } from "vitest";
import { api } from "./_generated/api";
import schema from "./schema";
import { modules } from "./test.setup";
import { qrToken, qrWindow } from "./lib/qr";

async function setup() {
  const t = convexTest(schema, modules);
  const host = t.withIdentity({ tokenIdentifier: "host|1", name: "Host" });
  await t.run(async (ctx) => {
    await ctx.db.insert("users", { tokenIdentifier: "host|1" });
  });
  const eventId = await host.mutation(api.events.create, {
    title: "Wedding",
    hosts: "Maya & Tom",
    eventType: "wedding",
    date: "2026-12-12",
    venue: "Nairobi",
  });
  const event = await t.run(async (ctx) => ctx.db.get("events", eventId));
  return { t, host, eventId, slug: event!.slug };
}

const rsvp = { name: "Guest", attending: "yes" as const, guestCount: 1 };

describe("rotating QR access", () => {
  it("open events stay public", async () => {
    const { t, slug, eventId } = await setup();
    const view = await t.query(api.events.getBySlug, { slug });
    expect(view?.locked).toBe(false);
    await t.mutation(api.rsvps.submit, { eventId, ...rsvp });
  });

  it("locks rotating events until a current token is redeemed", async () => {
    const { t, host, slug, eventId } = await setup();
    await host.mutation(api.events.setQrMode, { eventId, mode: "rotating", intervalMinutes: 5 });

    expect((await t.query(api.events.getBySlug, { slug }))?.locked).toBe(true);
    await expect(t.mutation(api.rsvps.submit, { eventId, ...rsvp })).rejects.toThrow();
    await expect(t.query(api.gifts.listPublic, { eventId })).rejects.toThrow();
    await expect(t.mutation(api.events.redeemQr, { slug, token: "bad" })).rejects.toThrow();

    const event = await t.run(async (ctx) => ctx.db.get("events", eventId));
    const token = await qrToken(event!.qrSecret!, qrWindow(5));
    const { pass } = await t.mutation(api.events.redeemQr, { slug, token });
    expect(pass).toBeTruthy();

    expect((await t.query(api.events.getBySlug, { slug, pass: pass! }))?.locked).toBe(false);
    await t.mutation(api.rsvps.submit, { eventId, pass: pass!, ...rsvp });
  });

  it("rejects tokens older than one window", async () => {
    const { t, host, slug, eventId } = await setup();
    await host.mutation(api.events.setQrMode, { eventId, mode: "rotating", intervalMinutes: 5 });
    const event = await t.run(async (ctx) => ctx.db.get("events", eventId));
    const stale = await qrToken(event!.qrSecret!, qrWindow(5) - 2);
    await expect(t.mutation(api.events.redeemQr, { slug, token: stale })).rejects.toThrow();
  });

  it("revoking access invalidates existing passes", async () => {
    const { t, host, slug, eventId } = await setup();
    await host.mutation(api.events.setQrMode, { eventId, mode: "rotating", intervalMinutes: 5 });
    const before = await t.run(async (ctx) => ctx.db.get("events", eventId));
    await host.mutation(api.events.resetQrAccess, { eventId });
    const view = await t.query(api.events.getBySlug, { slug, pass: before!.accessCode });
    expect(view?.locked).toBe(true);
  });

  it("only the host can change QR settings", async () => {
    const { t, eventId } = await setup();
    await t.run(async (ctx) => {
      await ctx.db.insert("users", { tokenIdentifier: "other|2" });
    });
    const other = t.withIdentity({ tokenIdentifier: "other|2" });
    await expect(
      other.mutation(api.events.setQrMode, { eventId, mode: "rotating", intervalMinutes: 5 }),
    ).rejects.toThrow();
  });
});
