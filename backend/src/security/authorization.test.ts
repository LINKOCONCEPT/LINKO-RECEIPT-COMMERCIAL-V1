import { describe, expect, it } from "vitest";
import { hasPermission } from "./authorization";
describe("authorization", () => {
  it("denies when no authenticated principal exists", () => expect(hasPermission(null, "orders.read")).toBe(false));
  it("denies permissions not explicitly granted", () => expect(hasPermission({ userId: "u1", tenantId: "t1", permissions: new Set(["orders.read"]) }, "orders.refund")).toBe(false));
  it("allows an explicitly granted permission", () => expect(hasPermission({ userId: "u1", tenantId: "t1", permissions: new Set(["orders.read"]) }, "orders.read")).toBe(true));
});
