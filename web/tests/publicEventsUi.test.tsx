/**
 * Unit/render tests for the public event UI: error mapping, poster optimisation, excerpt, the public query filter,
 * and server-rendered card / modal / empty-state markup. No browser, DB or network.
 */
import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { EventCard } from "../src/components/EventCard";
import { RegisterModal } from "../src/components/RegisterModal";
import { UpcomingEvents } from "../src/components/UpcomingEvents";
import { REGISTER_FIELDS, excerpt, isPastEvent, mapRegisterError, optimisePosterUrl } from "../src/lib/publicEvents";
import { publicEventFilter } from "../src/services/events";

const day = 86_400_000;
const card = (extra: Record<string, unknown> = {}) => ({
  slug: "ai-night", title: "AI Night", category: "workshop", type: "workshop", description: "Learn things", mode: "offline",
  startsAt: new Date(Date.now() + day).toISOString(), confirmedCount: 0,
  posterUrl: "https://res.cloudinary.com/demo/image/upload/v1/devpluscode/events/a.jpg", ...extra,
});

describe("mapRegisterError", () => {
  it("maps 400 issues to their fields", () => {
    const r = mapRegisterError(400, { error: "Invalid input", issues: [{ path: "email", message: "Enter a valid email address" }, { path: "name", message: "Too short" }] });
    expect(r.fieldErrors).toEqual({ email: "Enter a valid email address", name: "Too short" });
    expect(r.message).toBe("");
  });
  it("keeps the first message per field and puts unknown paths in the form message", () => {
    const r = mapRegisterError(400, { issues: [{ path: "phone", message: "a" }, { path: "phone", message: "b" }, { path: "website", message: "Invalid submission" }] });
    expect(r.fieldErrors).toEqual({ phone: "a" });
    expect(r.message).toBe("Invalid submission");
  });
  it("shows 'already registered' for a duplicate 409", () => {
    expect(mapRegisterError(409, { error: "You are already registered" }).message).toMatch(/already registered/);
    expect(mapRegisterError(409, null).message).toMatch(/already registered/);
  });
  it("passes through the server text for a non-duplicate 409 (closed/full)", () => {
    expect(mapRegisterError(409, { error: "Registration is closed" }).message).toBe("Registration is closed");
  });
  it("handles 429 and unexpected errors generically", () => {
    expect(mapRegisterError(429, null).message).toMatch(/Too many/);
    expect(mapRegisterError(500, null).message).toMatch(/Something went wrong/);
    expect(mapRegisterError(400, null).message).toMatch(/Something went wrong/);
  });
});

describe("poster, excerpt and past helpers", () => {
  it("adds f_auto,q_auto to Cloudinary URLs only once and leaves others alone", () => {
    const u = "https://res.cloudinary.com/demo/image/upload/v1/x.jpg";
    expect(optimisePosterUrl(u)).toBe("https://res.cloudinary.com/demo/image/upload/f_auto,q_auto/v1/x.jpg");
    expect(optimisePosterUrl(optimisePosterUrl(u))).toBe(optimisePosterUrl(u));
    expect(optimisePosterUrl("https://example.com/a.jpg")).toBe("https://example.com/a.jpg");
  });
  it("truncates long text at a word boundary and keeps short text", () => {
    expect(excerpt("short text")).toBe("short text");
    const out = excerpt("word ".repeat(100), 20);
    expect(out.length).toBeLessThanOrEqual(21);
    expect(out.endsWith("…")).toBe(true);
  });
  it("detects past events", () => {
    const now = new Date("2030-01-01T00:00:00Z");
    expect(isPastEvent("2029-12-31T00:00:00Z", now)).toBe(true);
    expect(isPastEvent("2030-01-02T00:00:00Z", now)).toBe(false);
  });
});

describe("publicEventFilter", () => {
  const now = new Date("2030-01-01T00:00:00Z");
  it("defaults to upcoming and published", () => {
    expect(publicEventFilter(undefined, {}, now)).toEqual({ status: "published", startsAt: { $gte: now } });
    expect(publicEventFilter("bogus", {}, now).startsAt).toEqual({ $gte: now });
  });
  it("returns past events for completed and cannot be overridden by extra filters", () => {
    expect(publicEventFilter("completed", { mode: "online", status: "draft", startsAt: 1 }, now))
      .toEqual({ mode: "online", status: "published", startsAt: { $lt: now } });
  });
  it("keeps the exact start-time boundary in upcoming and defaults unknown values to upcoming", () => {
    expect(publicEventFilter("upcoming", {}, now).startsAt).toEqual({ $gte: now });
    expect(publicEventFilter("completed", {}, now).startsAt).toEqual({ $lt: now });
    expect(publicEventFilter("", {}, now).startsAt).toEqual({ $gte: now });
  });
});

describe("rendered markup", () => {
  it("renders an upcoming card with poster alt, IST time, excerpt and a Register button", () => {
    const html = renderToStaticMarkup(<EventCard e={card()} />);
    expect(html).toContain('alt="AI Night"');
    // next/image URL-encodes the source it proxies.
    expect(html).toContain("f_auto%2Cq_auto");
    expect(html).toContain("IST");
    expect(html).toContain("Learn things");
    expect(html).toContain("workshop");
    expect(html).toContain("(min-width: 1024px) 384px");
    expect(html).toContain(">Register</button>");
    expect(html).not.toContain("Past event");
  });
  it("marks past events and omits the Register button", () => {
    const html = renderToStaticMarkup(<EventCard e={card({ startsAt: new Date(Date.now() - day).toISOString() })} />);
    expect(html).toContain("Past event");
    expect(html).not.toContain(">Register</button>");
  });
  it("renders the empty state when there are no items", () => {
    expect(renderToStaticMarkup(<UpcomingEvents items={[]} />)).toContain("No upcoming events announced yet");
  });
  it("renders the modal with 7 labelled fields, a honeypot and live error regions", () => {
    const html = renderToStaticMarkup(<RegisterModal slug="ai-night" title="AI Night" />);
    for (const f of REGISTER_FIELDS) {
      expect(html).toContain(`<label for="ai-night-${f.name}"`);
      expect(html).toContain(`>${f.label}</label>`);
      expect(html).toContain(`id="ai-night-${f.name}-error" aria-live="polite"`);
      expect(html).toContain(`id="ai-night-${f.name}"`);
    }
    expect((html.match(/ required/g) ?? []).length).toBe(7);
    expect(html).toContain("focus-visible:outline-2");
    expect(html).toContain('name="website"');
    expect(html).toContain('role="alert" aria-live="assertive"');
    expect(html).toContain("<dialog");
  });

  it("shows the completed empty state and keeps the listing grid responsive", () => {
    expect(renderToStaticMarkup(<UpcomingEvents items={[]} emptyMessage="No past events to show yet." />))
      .toContain("No past events to show yet.");
    const html = renderToStaticMarkup(<UpcomingEvents items={[card()]} />);
    expect(html).toContain("grid gap-5 sm:grid-cols-2 lg:grid-cols-3");
  });
});
