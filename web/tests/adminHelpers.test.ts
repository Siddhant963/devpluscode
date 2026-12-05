/**
 * Unit tests for the pure admin helpers (src/lib/adminGuard.ts, src/lib/adminForm.ts).
 * Covers: access decisions, poster file validation (type/5 MB), IST form conversion, payload building,
 * API issue -> field error mapping, delete dialog text and page parsing.
 */
import { describe, it, expect } from "vitest";
import { adminAccess } from "../src/lib/adminGuard";
import {
  POSTER_MAX_BYTES, buildEventPayload, deleteConfirmMessage, eventToFormValues, issuesToFieldErrors,
  parsePage, validatePosterFile, EMPTY_EVENT_VALUES,
} from "../src/lib/adminForm";

describe("adminAccess", () => {
  it("asks anonymous users to log in", () => expect(adminAccess(null, ["events:write"])).toBe("login"));
  it("forbids a member", () => expect(adminAccess({ role: "member" }, ["events:write", "registrations:read"])).toBe("forbidden"));
  it("allows when any one permission is held", () => expect(adminAccess({ role: "event_manager" }, ["registrations:read"])).toBe("ok"));
  it("forbids unknown roles instead of throwing", () => expect(adminAccess({ role: "ghost" }, ["events:write"])).toBe("forbidden"));
});

describe("validatePosterFile", () => {
  it.each(["image/jpeg", "image/png", "image/webp"])("accepts %s", (type) => expect(validatePosterFile({ type, size: 1000 })).toBeNull());
  it("accepts exactly 5 MB", () => expect(validatePosterFile({ type: "image/png", size: POSTER_MAX_BYTES })).toBeNull());
  it("rejects 5 MB + 1 byte", () => expect(validatePosterFile({ type: "image/png", size: POSTER_MAX_BYTES + 1 })).toMatch(/5 MB/));
  it("rejects gif and pdf", () => {
    expect(validatePosterFile({ type: "image/gif", size: 10 })).toMatch(/JPG, PNG or WebP/);
    expect(validatePosterFile({ type: "application/pdf", size: 10 })).not.toBeNull();
  });
  it("rejects an empty file", () => expect(validatePosterFile({ type: "image/png", size: 0 })).toMatch(/empty/));
});

describe("eventToFormValues / buildEventPayload", () => {
  const stored = {
    title: "Night", type: "workshop", startsAt: new Date("2027-01-05T13:00:00Z"), mode: "hybrid", venue: "Hall",
    description: "Long enough description", status: "published", posterUrl: "https://res.cloudinary.com/c/image/upload/x.png", posterPublicId: "x",
  };
  it("shows the start in IST regardless of server zone", () => expect(eventToFormValues(stored).startsAtIst).toBe("2027-01-05T18:30"));
  it("maps status to the published toggle", () => {
    expect(eventToFormValues(stored).published).toBe(true);
    expect(eventToFormValues({ ...stored, status: "draft" }).published).toBe(false);
  });
  it("falls back to safe defaults for odd stored values", () => {
    const v = eventToFormValues({ ...stored, type: undefined, mode: "weird", venue: null, posterUrl: null, posterPublicId: null });
    expect(v).toMatchObject({ type: "event", mode: "offline", venue: "", posterUrl: "", posterPublicId: "" });
  });
  it("omits venue for online events and empty poster fields", () => {
    const p = buildEventPayload({ ...EMPTY_EVENT_VALUES, mode: "online", venue: "stale" });
    expect(p).not.toHaveProperty("venue");
    expect(p).not.toHaveProperty("posterUrl");
  });
  it("includes venue and poster when present", () => {
    const p = buildEventPayload({ ...EMPTY_EVENT_VALUES, venue: "Hall", posterUrl: "https://a/b.png", posterPublicId: "b" });
    expect(p).toMatchObject({ venue: "Hall", posterUrl: "https://a/b.png", posterPublicId: "b" });
  });
});

describe("issuesToFieldErrors", () => {
  it("keeps the first message per field path", () => {
    expect(issuesToFieldErrors({ error: "Invalid input", issues: [{ path: "title", message: "Too short" }, { path: "title", message: "x" }, { path: "venue", message: "Required" }] }))
      .toEqual({ title: "Too short", venue: "Required" });
  });
  it("uses the error text as a form error when there are no issues", () => expect(issuesToFieldErrors({ error: "Forbidden" })).toEqual({ _form: "Forbidden" }));
  it("handles garbage bodies", () => {
    expect(issuesToFieldErrors(null)).toEqual({ _form: "Something went wrong" });
    expect(issuesToFieldErrors({ issues: [{ path: "", message: "root problem" }] })).toEqual({ _form: "root problem" });
  });
});

describe("deleteConfirmMessage", () => {
  it("includes the registration count", () => expect(deleteConfirmMessage("Night", 12)).toContain("12 registrations"));
  it("uses the singular for one", () => expect(deleteConfirmMessage("Night", 1)).toContain("1 registration "));
  it("states zero explicitly", () => expect(deleteConfirmMessage("Night", 0)).toContain("0 registrations"));
});

describe("parsePage", () => {
  it.each([[undefined, 1], ["abc", 1], ["0", 1], ["-3", 1], ["2", 2], [["4", "5"], 4], ["2.9", 2]])("parses %s as %s", (input, out) =>
    expect(parsePage(input as string | string[] | undefined)).toBe(out));
});
