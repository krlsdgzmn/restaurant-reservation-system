/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as auth from "../auth.js";
import type * as lib_authz from "../lib/authz.js";
import type * as lib_bookingRef from "../lib/bookingRef.js";
import type * as lib_crypto from "../lib/crypto.js";
import type * as lib_time from "../lib/time.js";
import type * as lib_validation from "../lib/validation.js";
import type * as reservations from "../reservations.js";
import type * as seed from "../seed.js";
import type * as settings from "../settings.js";
import type * as tables from "../tables.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  auth: typeof auth;
  "lib/authz": typeof lib_authz;
  "lib/bookingRef": typeof lib_bookingRef;
  "lib/crypto": typeof lib_crypto;
  "lib/time": typeof lib_time;
  "lib/validation": typeof lib_validation;
  reservations: typeof reservations;
  seed: typeof seed;
  settings: typeof settings;
  tables: typeof tables;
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
