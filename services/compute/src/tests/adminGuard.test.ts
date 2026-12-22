/**
 * Compute admin guard — platform-level routes.
 *
 * The compute routes guarded by `COMPUTE_ADMIN_USER_IDS` operate on
 * platform resources (regions, clusters, cluster members) that have no
 * owner scoping. Before the guard, any authenticated user could create a
 * region or attach a computor to any cluster. These tests pin the pure
 * membership logic, including the fail-closed empty-list case.
 */

import { describe, it, expect } from "vitest";
import { isAdminIn } from "../lib/admin.js";

describe("compute admin guard — isAdminIn", () => {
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
