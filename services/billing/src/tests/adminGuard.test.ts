/**
 * Billing admin guard — coupon creation (GHSA-7hj2-vmgg-x27q).
 *
 * POST /v1/admin/coupons was guarded only by app.authenticate, so any
 * authenticated user could mint promotional credit. The route now also
 * requires the caller to be in the billing admin allow-list. These tests
 * pin the pure membership logic, including the fail-closed empty-list case.
 */

import { describe, it, expect } from "vitest";
import { isAdminIn } from "../lib/admin.js";

describe("billing admin guard — isAdminIn", () => {
  it("accepts a configured admin", () => {
    expect(isAdminIn(["admin-1", "admin-2"], "admin-1")).toBe(true);
  });

  it("rejects a non-admin", () => {
    expect(isAdminIn(["admin-1", "admin-2"], "someone-else")).toBe(false);
  });

  it("fail-closed: an empty allow-list admits no one", () => {
    expect(isAdminIn([], "any-user")).toBe(false);
  });
});
