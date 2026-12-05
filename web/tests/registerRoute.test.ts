/**
 * Route tests for POST /api/events/[slug]/register: validation errors, rate limit, honeypot, success, and the
 * removal of DELETE. The service and DB are mocked; service behaviour is covered in integration.test.ts.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";

const { registerAndNotify } = vi.hoisted(() => ({ registerAndNotify: vi.fn() }));
vi.mock("../src/lib/db", () => ({ connectDB: vi.fn() }));
vi.mock("../src/lib/deps", () => ({ getMailer: () => ({ send: vi.fn() }) }));
vi.mock("../src/services/registration", () => ({ registerAndNotify }));

import * as route from "../src/app/api/events/[slug]/register/route";

const valid = {
  name: "Asha Rao", college: "IIT", email: "Asha@X.io", phone: "+919876543210",
  linkedin: "linkedin.com/in/asha", qualification: "BTech", tattooStyle: "Minimal",
};
let ipCounter = 0;
const call = (body: unknown, ip = `10.0.0.${++ipCounter}`) =>
  route.POST(
    new Request("http://t/api/events/e/register", { method: "POST", headers: { "x-forwarded-for": ip }, body: JSON.stringify(body) }),
    { params: Promise.resolve({ slug: "e" }) },
  );

beforeEach(() => registerAndNotify.mockReset());

describe("POST /api/events/[slug]/register", () => {
  it("returns 201 with regId, status and emailStatus", async () => {
    registerAndNotify.mockResolvedValue({ reg: { regId: "DPC-1", status: "confirmed" }, emailStatus: "sent" });
    const res = await call(valid);
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({ regId: "DPC-1", status: "confirmed", emailStatus: "sent" });
    expect(registerAndNotify.mock.calls[0][0].registration.email).toBe("asha@x.io");
  });

  it("returns 400 with per-field messages for invalid input", async () => {
    const res = await call({ ...valid, email: "nope", phone: "abc" });
    expect(res.status).toBe(400);
    const paths = (await res.json()).issues.map((i: { path: string }) => i.path);
    expect(paths).toEqual(expect.arrayContaining(["email", "phone"]));
    expect(registerAndNotify).not.toHaveBeenCalled();
  });

  it("returns 400 for a non-object body", async () => {
    expect((await call("not an object")).status).toBe(400);
  });

  it("returns per-field validation messages for an empty body", async () => {
    const res = await call({});
    expect(res.status).toBe(400);
    const issues = (await res.json()).issues;
    expect(issues).toEqual(expect.arrayContaining([
      expect.objectContaining({ path: "name" }),
      expect.objectContaining({ path: "email" }),
      expect.objectContaining({ path: "phone" }),
    ]));
    expect(registerAndNotify).not.toHaveBeenCalled();
  });

  it("fakes success for a filled honeypot and saves nothing", async () => {
    const res = await call({ ...valid, website: "http://spam" });
    expect(res.status).toBe(201);
    expect(registerAndNotify).not.toHaveBeenCalled();
  });

  it("returns 429 once an IP exceeds the limit", async () => {
    registerAndNotify.mockResolvedValue({ reg: { regId: "DPC-1", status: "confirmed" }, emailStatus: "sent" });
    const statuses: number[] = [];
    for (let i = 0; i < 12; i++) statuses.push((await call(valid, "9.9.9.9")).status);
    expect(statuses.at(-1)).toBe(429);
  });

  it("no longer exports DELETE", () => {
    expect((route as Record<string, unknown>).DELETE).toBeUndefined();
  });
});
