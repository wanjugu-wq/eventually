import { convexTest } from "convex-test";
import { describe, expect, it } from "vitest";
import { api } from "./_generated/api";
import schema from "./schema";
import { modules } from "./test.setup";
import { FREE_UPLOADS_PER_GUEST } from "./lib/limits";

const GUEST = "guestkey-aaaaaaaaaaaaaaaa";
const OTHER = "guestkey-bbbbbbbbbbbbbbbb";

async function setup() {
  const t = convexTest(schema, modules);
  const host = t.withIdentity({ tokenIdentifier: "host|1" });
  await t.run(async (ctx) => {
    await ctx.db.insert("users", { tokenIdentifier: "host|1" });
    await ctx.db.insert("users", { tokenIdentifier: "other|2" });
  });
  const eventId = await host.mutation(api.events.create, {
    title: "Wedding",
    hosts: "Maya & Tom",
    eventType: "wedding",
    date: "2026-12-12",
    venue: "Nairobi",
  });
  return { t, host, other: t.withIdentity({ tokenIdentifier: "other|2" }), eventId };
}

async function storeFile(t: ReturnType<typeof convexTest>, type: string) {
  const storageId = await t.run(async (ctx) => ctx.storage.store(new Blob(["x"], { type })));
  // convex-test doesn't record contentType like production does; set it directly
  await t.run(async (ctx) => {
    const db = ctx.db as unknown as { patch: (id: string, value: { contentType: string }) => Promise<void> };
    await db.patch(storageId, { contentType: type });
  });
  return storageId;
}

const page = { numItems: 50, cursor: null };

describe("guest gallery", () => {
  it("enforces the per-guest upload limit", async () => {
    const { t, eventId } = await setup();
    for (let i = 0; i < FREE_UPLOADS_PER_GUEST; i++) {
      const storageId = await storeFile(t, "image/jpeg");
      await t.mutation(api.media.save, { eventId, guestKey: GUEST, guestName: "Ann", storageId });
    }
    await expect(t.mutation(api.media.generateUploadUrl, { eventId, guestKey: GUEST })).rejects.toThrow(/limit/);
    const extra = await storeFile(t, "image/jpeg");
    await expect(t.mutation(api.media.save, { eventId, guestKey: GUEST, guestName: "Ann", storageId: extra })).rejects.toThrow(/limit/);
    // Another guest is unaffected
    await t.mutation(api.media.generateUploadUrl, { eventId, guestKey: OTHER });
    const quota = await t.query(api.media.myQuota, { eventId, guestKey: GUEST });
    expect(quota).toEqual({ limit: FREE_UPLOADS_PER_GUEST, used: FREE_UPLOADS_PER_GUEST });
  });

  it("rejects non-media files", async () => {
    const { t, eventId } = await setup();
    const storageId = await storeFile(t, "application/pdf");
    await expect(t.mutation(api.media.save, { eventId, guestKey: GUEST, guestName: "Ann", storageId })).rejects.toThrow();
  });

  it("only the uploader or host can delete, and only the host can feature", async () => {
    const { t, host, other, eventId } = await setup();
    const storageId = await storeFile(t, "video/mp4");
    const mediaId = await t.mutation(api.media.save, { eventId, guestKey: GUEST, guestName: "Ann", storageId });
    await expect(t.mutation(api.media.removeMine, { mediaId, guestKey: OTHER })).rejects.toThrow();
    await expect(other.mutation(api.media.setFeatured, { mediaId, featured: true })).rejects.toThrow();
    await expect(other.mutation(api.media.removeByHost, { mediaId })).rejects.toThrow();
    await host.mutation(api.media.setFeatured, { mediaId, featured: true });
    const featured = await t.query(api.media.listPublic, { eventId, filter: "featured", paginationOpts: page });
    expect(featured.page).toHaveLength(1);
    expect(featured.page[0].kind).toBe("video");
    await t.mutation(api.media.removeMine, { mediaId, guestKey: GUEST });
    const all = await t.query(api.media.listPublic, { eventId, filter: "all", paginationOpts: page });
    expect(all.page).toHaveLength(0);
  });
});

describe("guest messages", () => {
  it("are private to the host", async () => {
    const { t, host, other, eventId } = await setup();
    await t.mutation(api.messages.send, { eventId, guestKey: GUEST, guestName: "Ann", body: "Congrats!" });
    await expect(t.mutation(api.messages.send, { eventId, guestKey: GUEST, guestName: "Ann", body: "   " })).rejects.toThrow();
    await expect(t.query(api.messages.listForHost, { eventId, paginationOpts: page })).rejects.toThrow();
    await expect(other.query(api.messages.listForHost, { eventId, paginationOpts: page })).rejects.toThrow();
    const inbox = await host.query(api.messages.listForHost, { eventId, paginationOpts: page });
    expect(inbox.page.map((m) => m.body)).toEqual(["Congrats!"]);
    expect(await t.query(api.messages.listMine, { eventId, guestKey: OTHER })).toHaveLength(0);
    expect(await t.query(api.messages.listMine, { eventId, guestKey: GUEST })).toHaveLength(1);
  });
});
