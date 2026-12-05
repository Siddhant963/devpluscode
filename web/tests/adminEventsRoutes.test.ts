/**
 * Route tests for /api/admin/events/** and the public /api/events with auth, DB and services mocked:
 * 401/403/200 per route, the JSON content-type guard, registrations pagination and the removal of public POST.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";

const h = vi.hoisted(() => ({
  requirePermission: vi.fn(),
  svc: {
    createEvent: vi.fn(), updateEvent: vi.fn(), deleteEvent: vi.fn(), getEvent: vi.fn(), listAdmin: vi.fn(),
    listUpcoming: vi.fn(), listCompleted: vi.fn(),
  },
  listRegistrations: vi.fn(),
}));
vi.mock("@/lib/auth", async () => {
  const { HttpError } = await import("../src/lib/errors");
  return { HttpError, requirePermission: h.requirePermission };
});
vi.mock("../src/lib/db", () => ({ connectDB: vi.fn() }));
vi.mock("../src/lib/deps", () => ({ getImageStore: () => ({ destroy: vi.fn() }) }));
vi.mock("../src/services/events", () => h.svc);
vi.mock("../src/services/registration", () => ({ listRegistrations: h.listRegistrations }));
vi.mock("../src/models/ActivityLog", () => ({ ActivityLog: { create: vi.fn() } }));
vi.mock("../src/models/Event", () => ({ Event: { find: vi.fn(), countDocuments: vi.fn() }, EVENT_CATEGORIES: ["technology"] }));

import * as list from "../src/app/api/admin/events/route";
import * as one from "../src/app/api/admin/events/[id]/route";
import * as regs from "../src/app/api/admin/events/[id]/registrations/route";
import * as pub from "../src/app/api/events/route";
import { HttpError } from "../src/lib/errors";

const ctx = { params: Promise.resolve({ id: "abc" }) };
const JSON_H = { "content-type": "application/json" };
const req = (method: string, headers: Record<string, string> = JSON_H, body?: unknown) =>
  new Request("http://t/api/admin/events?page=2", { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });

// Every admin handler with a request builder, so auth is asserted uniformly.
const routes: [string, () => Promise<Response>, string][] = [
  ["GET list", () => list.GET(req("GET")), "events:write"],
  ["POST create", () => list.POST(req("POST", JSON_H, {})), "events:write"],
  ["GET one", () => one.GET(req("GET"), ctx), "events:write"],
  ["PATCH one", () => one.PATCH(req("PATCH", JSON_H, {}), ctx), "events:write"],
  ["DELETE one", () => one.DELETE(req("DELETE"), ctx), "events:write"],
  ["GET registrations", () => regs.GET(req("GET"), ctx), "registrations:read"],
];

beforeEach(() => {
  vi.clearAllMocks();
  h.requirePermission.mockResolvedValue({ _id: "u1" });
  h.svc.createEvent.mockResolvedValue({ slug: "s" });
  h.svc.updateEvent.mockResolvedValue({ slug: "s" });
  h.svc.deleteEvent.mockResolvedValue({ deletedRegistrations: 3 });
  h.svc.getEvent.mockResolvedValue({ title: "T", startsAt: "2030-01-01", registrationCount: 3 });
  h.svc.listAdmin.mockResolvedValue({ items: [], total: 0, page: 2, pages: 1 });
  h.listRegistrations.mockResolvedValue({ items: [], total: 0, page: 2, pages: 1 });
});

describe.each(routes)("%s", (_name, call, perm) => {
  it("returns 401 with no session", async () => {
    h.requirePermission.mockRejectedValue(new HttpError(401, "Authentication required"));
    expect((await call()).status).toBe(401);
  });
  it("returns 403 for a member", async () => {
    h.requirePermission.mockRejectedValue(new HttpError(403, "Forbidden"));
    expect((await call()).status).toBe(403);
  });
  it(`succeeds with ${perm}`, async () => {
    const res = await call();
    expect(res.status).toBeLessThan(300);
    expect(h.requirePermission).toHaveBeenCalledWith(perm);
  });
});

describe("admin route behaviour", () => {
  it("POST returns 201", async () => {
    expect((await list.POST(req("POST", JSON_H, {}))).status).toBe(201);
  });
  it("DELETE and detail GET expose the registration count", async () => {
    expect(await (await one.DELETE(req("DELETE"), ctx)).json()).toEqual({ ok: true, deletedRegistrations: 3 });
    expect((await (await one.GET(req("GET"), ctx)).json()).registrationCount).toBe(3);
  });
  it("registrations route is paginated and includes the event summary", async () => {
    const body = await (await regs.GET(req("GET"), ctx)).json();
    expect(h.listRegistrations).toHaveBeenCalledWith("abc", 2);
    expect(body).toMatchObject({ event: { title: "T" }, page: 2, pages: 1 });
  });
  it.each([
    ["POST", () => list.POST(req("POST", { "content-type": "text/plain" }, {}))],
    ["PATCH", () => one.PATCH(req("PATCH", {}, {}), ctx)],
    ["DELETE", () => one.DELETE(req("DELETE", { "content-type": "text/plain" }), ctx)],
  ])("%s without a JSON content type is rejected", async (_n, call) => {
    expect((await call()).status).toBe(415);
    expect(h.svc.createEvent).not.toHaveBeenCalled();
    expect(h.svc.deleteEvent).not.toHaveBeenCalled();
  });
});

describe("public /api/events", () => {
  it("is GET only", () => {
    expect(pub).not.toHaveProperty("POST");
    expect(pub).toHaveProperty("GET");
  });
  it("uses the upcoming rules for when=upcoming", async () => {
    h.svc.listUpcoming.mockResolvedValue([{ slug: "a" }]);
    const body = await (await pub.GET(new Request("http://t/api/events?when=upcoming"))).json();
    expect(body).toEqual({ items: [{ slug: "a" }], total: 1, page: 1, pages: 1 });
  });
  it("uses the completed query for when=completed", async () => {
    h.svc.listCompleted.mockResolvedValue({ items: [], total: 0, page: 1, pages: 1 });
    await pub.GET(new Request("http://t/api/events?when=completed&page=3"));
    expect(h.svc.listCompleted).toHaveBeenCalledWith(3, 12);
  });
});
