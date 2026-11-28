/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as business from "../business.js";
import type * as clientView from "../clientView.js";
import type * as events from "../events.js";
import type * as gifts from "../gifts.js";
import type * as lib_auth from "../lib/auth.js";
import type * as lib_guestAccess from "../lib/guestAccess.js";
import type * as lib_limits from "../lib/limits.js";
import type * as lib_qr from "../lib/qr.js";
import type * as liveScreen from "../liveScreen.js";
import type * as media from "../media.js";
import type * as messages from "../messages.js";
import type * as rsvps from "../rsvps.js";
import type * as team from "../team.js";
import type * as users from "../users.js";
import type * as videoBook from "../videoBook.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  business: typeof business;
  clientView: typeof clientView;
  events: typeof events;
  gifts: typeof gifts;
  "lib/auth": typeof lib_auth;
  "lib/guestAccess": typeof lib_guestAccess;
  "lib/limits": typeof lib_limits;
  "lib/qr": typeof lib_qr;
  liveScreen: typeof liveScreen;
  media: typeof media;
  messages: typeof messages;
  rsvps: typeof rsvps;
  team: typeof team;
  users: typeof users;
  videoBook: typeof videoBook;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
