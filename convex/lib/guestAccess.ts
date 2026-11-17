import { ConvexError } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";

// Open events are public; rotating events need the device pass handed out after a valid scan
export function hasGuestAccess(event: Doc<"events">, pass: string | undefined): boolean {
  if (event.qrMode !== "rotating") return true;
  return Boolean(event.accessCode) && pass === event.accessCode;
}

export async function requireGuestEvent(
  ctx: QueryCtx | MutationCtx,
  eventId: Id<"events">,
  pass: string | undefined,
): Promise<Doc<"events">> {
  const event = await ctx.db.get("events", eventId);
  if (!event) throw new ConvexError({ code: "NOT_FOUND", message: "Event not found" });
  if (!hasGuestAccess(event, pass)) {
    throw new ConvexError({ code: "FORBIDDEN", message: "Scan the event QR code to continue" });
  }
  return event;
}
