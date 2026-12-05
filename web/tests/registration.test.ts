/**
 * Unit tests for registration rules (src/services/rules.ts) and the RBAC `can` helper.
 *
 * Covers: event open/closed checks, answer validation, registration id format, role permissions.
 * Deliberately does NOT touch the database or HTTP layer.
 */
import { describe, it, expect } from "vitest";
import { assertOpen, checkAnswers, newRegId } from "../src/services/rules";
import { can } from "../src/lib/rbac";

const day = 86_400_000;
const base = { status: "published", startsAt: new Date(Date.now() + day) };

describe("registration rules", () => {
  it("allows open published events", () => expect(() => assertOpen(base)).not.toThrow());
  it("rejects drafts as not found", () => expect(() => assertOpen({ ...base, status: "draft" })).toThrow("not found"));
  it("rejects after the deadline", () =>
    expect(() => assertOpen({ ...base, registrationDeadline: new Date(Date.now() - 1000) })).toThrow("closed"));
  it("rejects after an event with no deadline has started", () =>
    expect(() => assertOpen({ ...base, startsAt: new Date(Date.now() - day) })).toThrow("closed"));
  it("enforces required custom fields", () =>
    expect(() => checkAnswers({ ...base, customFields: [{ key: "t", label: "T-shirt", required: true }] }, {})).toThrow("required"));
  it("generates unique registration ids", () => expect(new Set(Array.from({ length: 500 }, newRegId)).size).toBe(500));
});

describe("rbac", () => {
  it("members cannot write events or check in", () => {
    expect(can("member", "events:write")).toBe(false);
    expect(can("member", "events:checkin")).toBe(false);
  });
  it("volunteers can only check in", () => {
    expect(can("volunteer", "events:checkin")).toBe(true);
    expect(can("volunteer", "events:write")).toBe(false);
  });
  it("only super_admin assigns roles", () => {
    expect(can("admin", "roles:assign")).toBe(false);
    expect(can("super_admin", "roles:assign")).toBe(true);
  });
});
