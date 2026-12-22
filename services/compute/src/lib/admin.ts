/**
 * Admin authorization.
 *
 * Mirrors the convention used by the ann, marketplace and billing services:
 * admin-only endpoints check the caller's user ID against a configured
 * allow-list. Fail-closed — an empty list means there are no admins.
 *
 * The compute routes guarded here operate on platform-level resources
 * (regions, clusters, cluster members). None of them are scoped to the
 * caller: `createRegion`, `addClusterMember` and `removeClusterMember`
 * take the caller's user ID for the audit trail only, so any
 * authenticated user could create a region or attach a computor to any
 * cluster in the fleet.
 */

import { loadConfig } from "../config/index.js";

/** Pure membership check — exported so it can be tested without loading config. */
export function isAdminIn(
  adminIds: readonly string[],
  userId: string,
): boolean {
  return adminIds.includes(userId);
}

export function isAdmin(userId: string): boolean {
  return isAdminIn(loadConfig().COMPUTE_ADMIN_USER_IDS, userId);
}
