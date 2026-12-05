/**
 * Independent acceptance checks for the motion contract. These inspect rendered UI and source-level CSS wiring;
 * they deliberately do not replace the real-browser checker for computed animation behavior.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { UpcomingEvents } from "../src/components/UpcomingEvents";

const read = (file: string) => readFileSync(path.resolve(process.cwd(), file), "utf8");

describe("motion acceptance", () => {
  const css = read("src/app/globals.css");
  const template = read("src/app/template.tsx");
  const reveal = read("src/components/anim/Reveal.tsx");

  it("renders event cards in a staggered Reveal wrapper", () => {
    const html = renderToStaticMarkup(<UpcomingEvents items={[{
      slug: "acceptance", title: "Acceptance", category: "technology", description: "Event",
      startsAt: "2035-01-01T10:00:00.000Z", mode: "online", confirmedCount: 0,
    }]} />);
    expect(html).toContain("mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3");
    expect(read("src/components/UpcomingEvents.tsx")).toMatch(/<Reveal\s+stagger=\{0\.08\}/);
    expect(reveal).toMatch(/if \(!el \|\| prefersReducedMotion\(\)\) return/);
  });

  it("limits card and button hover transitions to transform, opacity and shadow", () => {
    expect(css).toMatch(/\.card-hover\s*\{[^}]*transition:\s*transform[^;]*box-shadow[^;]*;/);
    expect(css).toMatch(/\.btn\s*\{[^}]*transition:\s*transform[^;]*box-shadow[^;]*opacity[^;]*;/);
    expect(css).toMatch(/\.card-hover:hover,\s*\.card-hover:focus-within\s*\{[^}]*transform:/);
    expect(css).toMatch(/\.btn:focus-visible\s*\{[^}]*box-shadow:/);
  });

  it("has dialog entry and exit transitions and reduced motion disables all motion in one media rule", () => {
    expect(css).toMatch(/\.reg-dialog\s*\{[^}]*opacity: 0;[^}]*transform: scale\([^)]*\);[^}]*transition:[^}]*opacity[^}]*transform/);
    expect(css).toMatch(/\.reg-dialog::backdrop\s*\{[^}]*opacity: 0;[^}]*transition:[^}]*opacity/);
    expect(css).toContain("@starting-style");
    expect(css).toMatch(/@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{([\s\S]*)\n\}/);
    const reduced = css.match(/@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{([\s\S]*)\n\}/)?.[1] ?? "";
    expect(reduced).toMatch(/\*\s*,\s*\*::before\s*,\s*\*::after\s*\{[^}]*animation:\s*none !important;[^}]*transition:\s*none !important;/);
    expect(reduced).toMatch(/::view-transition-(?:group|image-pair|old|new)\(\*\)[\s\S]*animation:\s*none !important/);
  });

  it("uses React ViewTransition in the App Router template", () => {
    expect(template).toMatch(/import\s*\{\s*ViewTransition\s*\}\s*from\s*"react"/);
    expect(template).toMatch(/<ViewTransition[^>]*default="auto"[^>]*>/);
    expect(template).toContain("{children}");
  });

  it("adds no motion-related package dependency", () => {
    const pkg = JSON.parse(read("package.json")) as { dependencies: Record<string, string>; devDependencies: Record<string, string> };
    expect(pkg.dependencies).not.toHaveProperty("view-transitions");
    expect(pkg.devDependencies).not.toHaveProperty("view-transitions");
  });
});
