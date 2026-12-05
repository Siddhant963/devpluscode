/**
 * Independent checks for the section-heading portion of the motion brief.
 * This covers the page-level call sites beyond the shared event-card component.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const read = (file: string) => readFileSync(path.resolve(process.cwd(), file), "utf8");

describe("section heading reveal acceptance", () => {
  it("wraps home section headings in Reveal", () => {
    const home = read("src/app/page.tsx");
    const wrappedHeadings = home.match(/<Reveal[^>]*>\s*<h[12][^>]*>[\s\S]*?<\/h[12]>\s*<\/Reveal>/g) ?? [];

    expect(wrappedHeadings.length).toBeGreaterThanOrEqual(4);
    expect(home).toMatch(/<UpcomingEvents items=\{upcoming as never\}/);
  });

  it("wraps the events page heading in Reveal", () => {
    const events = read("src/app/events/page.tsx");

    expect(events).toMatch(/<Reveal>\s*<h1[^>]*>Events<\/h1>\s*<\/Reveal>/);
  });
});
