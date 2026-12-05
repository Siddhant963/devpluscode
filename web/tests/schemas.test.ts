/**
 * Unit tests for eventInput/registrationInput: validation limits, phone/email
 * normalisation, honeypot, IST->UTC conversion and type->category mapping.
 * Pure logic only: no DB, no network.
 */
import { describe, it, expect } from "vitest";
import { eventInput, registrationInput } from "../src/lib/schemas";
import { categoryForType } from "../src/lib/eventType";

const validReg = {
  name: "Asha Rao", college: "IIT Delhi", email: "asha@example.com", phone: "9876543210",
  linkedin: "linkedin.com/in/asha", qualification: "B.Tech", tattooStyle: "Minimal line art",
};
const issuePaths = (r: { error?: { issues: { path: PropertyKey[] }[] } }) =>
  (r.error?.issues ?? []).map((i) => i.path.join("."));

describe("registrationInput", () => {
  it("accepts valid input", () => expect(registrationInput.safeParse(validReg).success).toBe(true));

  it("lowercases and trims the email", () => {
    const r = registrationInput.parse({ ...validReg, email: "  Asha@Example.COM " });
    expect(r.email).toBe("asha@example.com");
  });

  it.each(["name", "college", "email", "phone", "linkedin", "qualification", "tattooStyle"])("rejects empty %s", (f) => {
    expect(issuePaths(registrationInput.safeParse({ ...validReg, [f]: "" }))).toContain(f);
  });

  it.each([["name", 101], ["college", 151], ["linkedin", 201], ["qualification", 101], ["tattooStyle", 101]])(
    "rejects too-long %s", (f, n) => {
      expect(issuePaths(registrationInput.safeParse({ ...validReg, [f]: "a".repeat(n as number) }))).toContain(f);
    });

  it("rejects an email over 254 characters", () => {
    expect(registrationInput.safeParse({ ...validReg, email: `${"a".repeat(250)}@x.io` }).success).toBe(false);
  });

  it.each(["not-an-email", "a@b", "a b@c.com"])("rejects bad email %s", (email) => {
    expect(issuePaths(registrationInput.safeParse({ ...validReg, email }))).toContain("email");
  });

  it.each(["12345", "abc1234567", "+1234567890123456", "98765x43210"])("rejects bad phone %s", (phone) => {
    expect(issuePaths(registrationInput.safeParse({ ...validReg, phone }))).toContain("phone");
  });

  it.each([["+91 98765 43210", "+919876543210"], ["+91-98765-43210", "+919876543210"], ["98765 - 43210", "9876543210"]])(
    "normalises phone %s", (input, expected) => {
      expect(registrationInput.parse({ ...validReg, phone: input }).phone).toBe(expected);
    });

  it("rejects a filled honeypot", () => {
    expect(issuePaths(registrationInput.safeParse({ ...validReg, website: "http://spam" }))).toContain("website");
  });

  it("accepts an empty honeypot", () => {
    expect(registrationInput.safeParse({ ...validReg, website: "" }).success).toBe(true);
  });
});

const validEvent = {
  title: "Intro to Rust", description: "A hands-on workshop for beginners.", type: "workshop",
  startsAtIst: "2027-01-05T18:30", mode: "offline", venue: "Room 101",
  posterUrl: "https://res.cloudinary.com/demo/image/upload/p.jpg", posterPublicId: "devpluscode/events/p",
};

describe("eventInput", () => {
  it("converts IST input to the right UTC instant", () => {
    expect(eventInput.parse(validEvent).startsAt.toISOString()).toBe("2027-01-05T13:00:00.000Z");
  });

  it("defaults to published", () => expect(eventInput.parse(validEvent).published).toBe(true));

  it.each(["offline", "hybrid"])("rejects %s mode without a venue", (mode) => {
    expect(issuePaths(eventInput.safeParse({ ...validEvent, mode, venue: undefined }))).toContain("venue");
  });

  it("allows online mode without a venue", () => {
    expect(eventInput.safeParse({ ...validEvent, mode: "online", venue: undefined }).success).toBe(true);
  });

  it("rejects a published item without a poster URL", () => {
    expect(issuePaths(eventInput.safeParse({ ...validEvent, posterUrl: undefined }))).toContain("posterUrl");
  });

  it("allows an unpublished item without a poster URL", () => {
    expect(eventInput.safeParse({ ...validEvent, posterUrl: undefined, published: false }).success).toBe(true);
  });

  it("rejects a non-https poster URL", () => {
    expect(issuePaths(eventInput.safeParse({ ...validEvent, posterUrl: "http://x.io/p.jpg" }))).toContain("posterUrl");
  });

  it.each(["2027-02-30T10:00", "tomorrow", ""])("rejects bad IST date %j", (startsAtIst) => {
    expect(issuePaths(eventInput.safeParse({ ...validEvent, startsAtIst }))).toContain("startsAtIst");
  });

  it("rejects an unknown type", () => {
    expect(eventInput.safeParse({ ...validEvent, type: "party" }).success).toBe(false);
  });

  it("maps type to category", () => {
    expect(eventInput.parse(validEvent).category).toBe("workshop");
    expect(eventInput.parse({ ...validEvent, type: "event" }).category).toBe("technology");
    expect(categoryForType("workshop")).toBe("workshop");
    expect(categoryForType("event")).toBe("technology");
  });
});
