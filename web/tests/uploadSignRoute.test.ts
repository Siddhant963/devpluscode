/** Route test for POST /api/admin/uploads/sign with `@/lib/auth` mocked (no DB, no network). */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const requirePermission = vi.hoisted(() => vi.fn());
vi.mock("@/lib/auth", async () => {
  const { HttpError } = await import("../src/lib/errors");
  return { HttpError, requirePermission };
});

import { POST } from "../src/app/api/admin/uploads/sign/route";
import { HttpError } from "../src/lib/errors";

beforeEach(() => {
  requirePermission.mockReset();
  vi.stubEnv("CLOUDINARY_CLOUD_NAME", "democloud");
  vi.stubEnv("CLOUDINARY_API_KEY", "key123");
  vi.stubEnv("CLOUDINARY_API_SECRET", "topsecretvalue");
});
afterEach(() => vi.unstubAllEnvs());

describe("POST /api/admin/uploads/sign", () => {
  it("returns 401 with no session", async () => {
    requirePermission.mockRejectedValue(new HttpError(401, "Authentication required"));
    expect((await POST()).status).toBe(401);
  });
  it("returns 403 for a member", async () => {
    requirePermission.mockRejectedValue(new HttpError(403, "Forbidden"));
    expect((await POST()).status).toBe(403);
  });
  it("returns 200 with only the public fields and never the secret", async () => {
    requirePermission.mockResolvedValue({ _id: "u1" });
    const res = await POST();
    expect(res.status).toBe(200);
    expect(requirePermission).toHaveBeenCalledWith("events:write");
    expect(await res.clone().text()).not.toContain("topsecretvalue");
    expect(Object.keys(await res.json()).sort()).toEqual(["apiKey", "cloudName", "folder", "signature", "timestamp"]);
  });
  it("returns 503 when Cloudinary is not configured", async () => {
    requirePermission.mockResolvedValue({ _id: "u1" });
    vi.stubEnv("CLOUDINARY_API_SECRET", "");
    expect((await POST()).status).toBe(503);
  });
});
