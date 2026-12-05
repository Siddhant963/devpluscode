/** Independent acceptance edge cases for signed uploads and confirmation mail; all I/O is mocked. */
import { afterEach, describe, expect, it, vi } from "vitest";

import { isOwnedPosterUrl } from "../src/lib/cloudinary";
import { buildConfirmationEmail } from "../src/services/confirmationEmail";

afterEach(() => vi.unstubAllEnvs());

describe("poster URL ownership boundary", () => {
  it("rejects lookalike hosts, credentials, query-only tricks, and alternate resource paths", () => {
    vi.stubEnv("CLOUDINARY_CLOUD_NAME", "democloud");
    const goodPath = "/democloud/image/upload/devpluscode/events/poster.jpg";
    expect(isOwnedPosterUrl(`https://res.cloudinary.com.attacker.test${goodPath}`)).toBe(false);
    expect(isOwnedPosterUrl(`https://user@res.cloudinary.com${goodPath}`)).toBe(false);
    expect(isOwnedPosterUrl(`https://res.cloudinary.com/democloud/video/upload/devpluscode/events/poster.jpg`)).toBe(false);
    expect(isOwnedPosterUrl(`https://res.cloudinary.com/democloud/image/upload/other/poster.jpg?folder=devpluscode/events`)).toBe(false);
  });

  it("rejects a repeated slash that disguises an empty public id", () => {
    vi.stubEnv("CLOUDINARY_CLOUD_NAME", "democloud");
    expect(isOwnedPosterUrl("https://res.cloudinary.com/democloud/image/upload/devpluscode/events//")).toBe(false);
  });
});

describe("confirmation email user text boundary", () => {
  it("escapes every submitted field in HTML while retaining the literal values in text", () => {
    const hostile = "<script>&\"'";
    const email = buildConfirmationEmail(
      { title: hostile, startsAt: new Date("2027-01-05T13:00:00Z"), mode: "online", venue: hostile },
      {
        regId: hostile, status: "confirmed", name: hostile, email: "a&b@example.com", college: hostile,
        phone: hostile, linkedin: hostile, qualification: hostile, tattooStyle: hostile,
      },
    );
    expect(email.html).not.toContain("<script>");
    expect(email.html).toContain("&lt;script&gt;&amp;&quot;&#39;");
    expect(email.text).toContain(hostile);
  });

  it("removes mixed CR/LF subject injection attempts into a single line", () => {
    const { subject } = buildConfirmationEmail(
      { title: "Workshop\r\nBcc: attacker@example.com", startsAt: new Date("2027-01-05T13:00:00Z"), mode: "online" },
      { regId: "x", status: "confirmed", name: "A", email: "a@example.com" },
    );
    expect(subject).not.toMatch(/[\r\n]/);
    expect(subject).toContain("Workshop Bcc: attacker@example.com");
  });
});
