import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  users: defineTable({
    tokenIdentifier: v.string(),
    name: v.optional(v.string()),
    email: v.optional(v.string()),
    // App owner(s) who approve business accounts
    role: v.optional(v.literal("admin")),
    // Business accounts are requested by hosts and approved manually by an admin
    businessStatus: v.optional(v.union(v.literal("pending"), v.literal("approved"), v.literal("rejected"))),
    businessName: v.optional(v.string()),
    businessPhone: v.optional(v.string()),
    businessRequestedAt: v.optional(v.string()),
  })
    .index("by_token", ["tokenIdentifier"])
    .index("by_businessStatus", ["businessStatus"]),

  // Team members who help a business owner manage all of its events
  teamMembers: defineTable({
    ownerId: v.id("users"),
    userId: v.id("users"),
    joinedAt: v.string(),
  })
    .index("by_owner_and_user", ["ownerId", "userId"])
    .index("by_user", ["userId"]),

  teamInvites: defineTable({
    ownerId: v.id("users"),
    code: v.string(),
    createdAt: v.string(),
  })
    .index("by_code", ["code"])
    .index("by_owner", ["ownerId"]),

  events: defineTable({
    hostId: v.id("users"),
    slug: v.string(),
    title: v.string(),
    hosts: v.string(),
    eventType: v.string(),
    date: v.string(), // YYYY-MM-DD local calendar day
    time: v.optional(v.string()),
    venue: v.string(),
    welcomeMessage: v.optional(v.string()),
    coverImageUrl: v.optional(v.string()),
    rsvpCount: v.number(),
    attendingCount: v.number(),
    // Rotating QR access (missing = open link)
    qrMode: v.optional(v.union(v.literal("open"), v.literal("rotating"))),
    qrSecret: v.optional(v.string()),
    qrIntervalMinutes: v.optional(v.number()),
    // Device pass granted after a valid scan; rotating it revokes all passes
    accessCode: v.optional(v.string()),
    // Live Screen: guest messages appear on the venue screen only when the host turns this on
    liveShowMessages: v.optional(v.boolean()),
    // Business accounts: who the event is being run for
    clientName: v.optional(v.string()),
    clientPhone: v.optional(v.string()),
    clientEmail: v.optional(v.string()),
    clientNotes: v.optional(v.string()),
    // View-only handover link for the client (missing = disabled)
    clientViewCode: v.optional(v.string()),
  })
    .index("by_host", ["hostId"])
    .index("by_slug", ["slug"])
    .index("by_clientViewCode", ["clientViewCode"]),

  rsvps: defineTable({
    eventId: v.id("events"),
    name: v.string(),
    email: v.optional(v.string()),
    phone: v.optional(v.string()),
    attending: v.union(v.literal("yes"), v.literal("no"), v.literal("maybe")),
    guestCount: v.number(),
    dietaryNotes: v.optional(v.string()),
    message: v.optional(v.string()),
    table: v.optional(v.string()),
    checkedIn: v.boolean(),
  }).index("by_event", ["eventId"]),

  gifts: defineTable({
    eventId: v.id("events"),
    name: v.string(),
    description: v.optional(v.string()),
    giftType: v.union(
      v.literal("physical"),
      v.literal("group"),
      v.literal("voucher"),
      v.literal("service"),
      v.literal("cash"),
      v.literal("custom"),
    ),
    price: v.optional(v.number()),
    link: v.optional(v.string()),
    imageUrl: v.optional(v.string()),
    status: v.union(
      v.literal("available"),
      v.literal("pledged"),
      v.literal("confirmed"),
      v.literal("received"),
    ),
    // Gifter details are private to hosts
    gifterName: v.optional(v.string()),
    gifterContact: v.optional(v.string()),
    gifterNote: v.optional(v.string()),
    // Secret returned to the pledging guest so only they can return it
    pledgeCode: v.optional(v.string()),
    pledgedAt: v.optional(v.string()),
  }).index("by_event", ["eventId"]),

  // Guest photo/video uploads. guestKey is a random per-device id (guests have no accounts)
  media: defineTable({
    eventId: v.id("events"),
    storageId: v.id("_storage"),
    kind: v.union(v.literal("photo"), v.literal("video")),
    guestKey: v.string(),
    guestName: v.string(),
    caption: v.optional(v.string()),
    featured: v.boolean(),
  })
    .index("by_event", ["eventId"])
    .index("by_event_and_kind", ["eventId", "kind"])
    .index("by_event_and_featured", ["eventId", "featured"])
    .index("by_event_and_guestKey", ["eventId", "guestKey"]),

  // Written messages to the hosts, kept separate from the gallery and private to hosts
  messages: defineTable({
    eventId: v.id("events"),
    guestKey: v.string(),
    guestName: v.string(),
    body: v.string(),
  })
    .index("by_event", ["eventId"])
    .index("by_event_and_guestKey", ["eventId", "guestKey"]),

  // Guest video tributes, kept separate from the photo/video gallery. guestKey is the same per-device id
  videoBookEntries: defineTable({
    eventId: v.id("events"),
    storageId: v.id("_storage"),
    guestKey: v.string(),
    guestName: v.string(),
    message: v.optional(v.string()),
    duration: v.optional(v.number()),
    status: v.union(v.literal("ready"), v.literal("processing"), v.literal("failed")),
    createdAt: v.number(),
  })
    .index("by_event", ["eventId"])
    .index("by_event_and_status", ["eventId", "status"])
    .index("by_event_and_guestKey", ["eventId", "guestKey"]),

  giftAlerts: defineTable({
    eventId: v.id("events"),
    giftName: v.string(),
    gifterName: v.string(),
    createdAt: v.string(),
    read: v.boolean(),
  }).index("by_event_and_read", ["eventId", "read"]),
});