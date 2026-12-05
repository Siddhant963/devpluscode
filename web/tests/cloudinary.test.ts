/** Unit tests for lib/cloudinary.ts: signing known answer, poster URL ownership and destroy. No network. */
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { signUpload, isOwnedPosterUrl, CloudinaryImageStore } from "../src/lib/cloudinary";

beforeEach(() => {
  vi.stubEnv("CLOUDINARY_CLOUD_NAME", "democloud");
  vi.stubEnv("CLOUDINARY_API_KEY", "key123");
  vi.stubEnv("CLOUDINARY_API_SECRET", "testsecret");
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("signUpload", () => {
  it("matches a known-answer SHA-1 signature", () => {
    // sha1("folder=devpluscode/events&timestamp=1700000000testsecret"), computed independently with sha1sum.
    expect(signUpload(new Date(1_700_000_000_000))).toEqual({
      cloudName: "democloud",
      apiKey: "key123",
      timestamp: 1_700_000_000,
      folder: "devpluscode/events",
      signature: "0489da9d664cc0bb1001d65a8a4ee3106e372ada",
    });
  });
  it("throws when Cloudinary is not configured", () => {
    vi.stubEnv("CLOUDINARY_API_SECRET", "");
    expect(() => signUpload()).toThrow("not configured");
  });
});

describe("isOwnedPosterUrl", () => {
  const ok = "https://res.cloudinary.com/democloud/image/upload/v1/devpluscode/events/abc.jpg";
  it("accepts a valid URL, with or without a version", () => {
    expect(isOwnedPosterUrl(ok)).toBe(true);
    expect(isOwnedPosterUrl("https://res.cloudinary.com/democloud/image/upload/devpluscode/events/abc")).toBe(true);
  });
  it("rejects a wrong host", () => expect(isOwnedPosterUrl(ok.replace("res.cloudinary.com", "evil.com"))).toBe(false));
  it("rejects a wrong cloud name", () => expect(isOwnedPosterUrl(ok.replace("democloud", "other"))).toBe(false));
  it("rejects a wrong folder", () => expect(isOwnedPosterUrl(ok.replace("events", "other"))).toBe(false));
  it("rejects non-https", () => expect(isOwnedPosterUrl(ok.replace("https:", "http:"))).toBe(false));
  it("rejects traversal, garbage and an unconfigured cloud", () => {
    expect(isOwnedPosterUrl("https://res.cloudinary.com/democloud/image/upload/devpluscode/events/../x.jpg")).toBe(false);
    expect(isOwnedPosterUrl("not a url")).toBe(false);
    vi.stubEnv("CLOUDINARY_CLOUD_NAME", "");
    expect(isOwnedPosterUrl(ok)).toBe(false);
  });
  it("rejects a URL that names only the owned folder without a public id", () => {
    expect(isOwnedPosterUrl("https://res.cloudinary.com/democloud/image/upload/devpluscode/events/")).toBe(false);
  });
  it("rejects a URL carrying userinfo (credentials)", () => {
    expect(isOwnedPosterUrl("https://user@res.cloudinary.com/democloud/image/upload/devpluscode/events/a")).toBe(false);
    expect(isOwnedPosterUrl("https://user:pw@res.cloudinary.com/democloud/image/upload/devpluscode/events/a")).toBe(false);
  });
  it("rejects an empty public id or empty path segments after the folder", () => {
    const base = "https://res.cloudinary.com/democloud/image/upload/devpluscode/events";
    for (const tail of ["/", "//", "//x", "/a//b"]) expect(isOwnedPosterUrl(base + tail)).toBe(false);
  });
});

describe("CloudinaryImageStore.destroy", () => {
  it("sends one signed request with a timeout signal", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ result: "ok" })));
    vi.stubGlobal("fetch", fetchMock);
    await new CloudinaryImageStore().destroy("devpluscode/events/abc");
    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://api.cloudinary.com/v1_1/democloud/image/destroy");
    expect(init.signal).toBeInstanceOf(AbortSignal);
    const body = init.body as URLSearchParams;
    expect(body.get("public_id")).toBe("devpluscode/events/abc");
    expect(body.get("signature")).toMatch(/^[0-9a-f]{40}$/);
    expect(body.has("api_secret")).toBe(false);
  });
  it("rejects on a non-2xx response", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("{}", { status: 500 })));
    await expect(new CloudinaryImageStore().destroy("devpluscode/events/abc")).rejects.toThrow("500");
  });
  it("treats an already-deleted image as success", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ result: "not found" }))));
    await expect(new CloudinaryImageStore().destroy("devpluscode/events/abc")).resolves.toBeUndefined();
  });
});
