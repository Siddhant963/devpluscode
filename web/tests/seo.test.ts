/**
 * Unit tests for SEO helpers (src/lib/seo.ts): absolute URLs, indexing switch, metadata and JSON-LD builders.
 *
 * Deliberately pure: env vars are set per test, no network or rendering.
 */
import { describe, it, expect, beforeEach } from "vitest";
import { abs, eventLd, organizationLd, breadcrumbLd, indexingAllowed, buildMetadata } from "../src/lib/seo";

beforeEach(() => { process.env.APP_URL = "https://devpluscode.example"; process.env.SEO_INDEXING = "true"; });

const base = { slug: "ai-workshop", title: "AI Workshop", description: "d".repeat(40), startsAt: "2030-01-01T10:00:00Z", mode: "offline" as const, venue: "SRGI, Jabalpur" };

describe("SEO", () => {
  it("builds absolute canonical URLs", () => expect(buildMetadata({ title: "t", description: "d", path: "/events" }).alternates?.canonical).toBe("https://devpluscode.example/events"));
  it("blocks indexing on localhost and when not enabled", () => {
    process.env.APP_URL = "http://localhost:3000"; expect(indexingAllowed()).toBe(false);
    process.env.APP_URL = "https://devpluscode.example"; process.env.SEO_INDEXING = "false"; expect(indexingAllowed()).toBe(false);
  });
  it("allows indexing only on a real domain with the flag on", () => expect(indexingAllowed()).toBe(true));
  it("organization lists official social profiles and Jabalpur origin", () => {
    const o = organizationLd() as { sameAs: string[]; address: { addressLocality: string } };
    expect(o.sameAs).toContain("https://www.instagram.com/devpluscode/");
    expect(o.address.addressLocality).toBe("Jabalpur");
  });
  it("offline event uses a Place and offline attendance mode", () => {
    const e = eventLd(base) as { eventAttendanceMode: string; location: { "@type": string } };
    expect(e.eventAttendanceMode).toContain("OfflineEventAttendanceMode");
    expect(e.location["@type"]).toBe("Place");
  });
  it("online event exposes the public page, never a private meeting link", () => {
    const e = eventLd({ ...base, mode: "online" }) as { location: { url: string } };
    expect(e.location.url).toBe(abs("/events/ai-workshop"));
  });
  it("breadcrumbs are positioned from 1", () => {
    const b = breadcrumbLd([{ name: "Home", path: "/" }, { name: "Events", path: "/events" }]) as { itemListElement: { position: number }[] };
    expect(b.itemListElement.map((i) => i.position)).toEqual([1, 2]);
  });
});
