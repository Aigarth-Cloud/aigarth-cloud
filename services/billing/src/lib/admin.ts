/**
 * Admin authorization.
 *
 * Mirrors the convention used by the ann and marketplace services:
 * admin-only endpoints check the caller's user ID against a configured
 * allow-list. Fail-closed — an empty list means there are no admins.
 *
 * GHSA-7hj2-vmgg-x27q: POST /v1/admin/coupons mints promotional credit
 * and was guarded by `app.authenticate` alone, so any authenticated user
 * could mint credit.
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
  return isAdminIn(loadConfig().BILLING_ADMIN_USER_IDS, userId);
}
