/**
 * Acceptance tests for accessible admin event forms.
 * Verifies user-facing labels, live validation regions and conditional venue rendering without a browser.
 * Deliberately does not test upload network calls or event API behaviour, which have separate route tests.
 */
import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));

import { EventForm } from "../src/components/admin/EventForm";
import { PosterUploader } from "../src/components/admin/PosterUploader";
import { EMPTY_EVENT_VALUES } from "../src/lib/adminForm";

/** Renders a component to static HTML for semantic and accessible-name assertions. */
function markup(element: React.ReactElement): string {
  return renderToStaticMarkup(element);
}

describe("admin event form accessibility", () => {
  it("labels the event fields and exposes live per-field and form errors", () => {
    const html = markup(<EventForm />);
    for (const field of ["Title", "Type", "Mode", "Starts (IST, Indian Standard Time)", "Venue", "Description", "Poster (JPG, PNG or WebP, max 5 MB)"]) {
      expect(html).toContain(`>${field}</label>`);
    }
    expect(html).toContain('id="title-error" aria-live="polite"');
    expect(html).toContain('id="startsAtIst-error" aria-live="polite"');
    expect(html).toContain('id="poster-error" aria-live="polite"');
    expect(html).toContain('role="alert" aria-live="assertive"');
    expect(html).toContain("Published (visible on the public site)");
  });

  it("omits venue for online events and keeps a label for the publication toggle", () => {
    const html = markup(<EventForm initial={{ ...EMPTY_EVENT_VALUES, mode: "online" }} />);
    expect(html).not.toContain(">Venue</label>");
    expect(html).toContain("Published (visible on the public site)");
  });

  it("uses the event title as preview alt text and labels the replace control", () => {
    const html = markup(<PosterUploader value={{ url: "https://res.cloudinary.com/demo/image/upload/poster.webp", publicId: "poster" }} onChange={vi.fn()} altText="Robotics Night" />);
    expect(html).toContain('alt="Poster preview for Robotics Night"');
    expect(html).toContain('for="poster"');
    expect(html).toContain('id="poster-error" aria-live="polite"');
    expect(html).toContain("Choose a file to replace the poster.");
  });
});
