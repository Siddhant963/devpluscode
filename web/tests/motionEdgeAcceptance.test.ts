/**
 * Independent edge checks for Task 7 motion accessibility and scope.
 * These inspect the CSS contract without replacing browser-level validation.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const css = readFileSync(path.resolve(process.cwd(), "src/app/globals.css"), "utf8");

describe("motion edge acceptance", () => {
  it("keeps new hover and dialog transition properties within the approved set", () => {
    const motionRules = [
      css.match(/\.card-hover\s*\{([^}]*)\}/)?.[1] ?? "",
      css.match(/\.btn\s*\{([^}]*)\}/)?.[1] ?? "",
      css.match(/\.reg-dialog\s*\{([^}]*)\}/)?.[1] ?? "",
      css.match(/\.reg-dialog::backdrop\s*\{([^}]*)\}/)?.[1] ?? "",
    ].join("\n");
    const transitionLists = [...motionRules.matchAll(/transition:\s*([^;]+);/g)].map((match) => match[1]);
    expect(transitionLists.length).toBeGreaterThanOrEqual(4);
    for (const list of transitionLists) {
      for (const property of list.split(",").map((part) => part.trim().split(/\s+/)[0])) {
        expect(["transform", "opacity", "box-shadow", "overlay", "display"]).toContain(property);
      }
    }
  });

  it("disables reduced-motion view-transition pseudo-elements in the shared rule", () => {
    const mediaRules = [...css.matchAll(/@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{([\s\S]*?)\n\}/g)];
    expect(mediaRules).toHaveLength(1);
    const reduced = mediaRules[0][1];
    for (const pseudo of ["group", "image-pair", "old", "new"]) {
      expect(reduced).toMatch(new RegExp(`::view-transition-${pseudo}\\(\\*\\)[^}]*animation:\\s*none\\s*!important`));
    }
    expect(reduced).toMatch(/\.reg-dialog[^}]*transition:\s*none/);
    expect(reduced).toMatch(/\*\s*,\s*\*::before\s*,\s*\*::after\s*\{[^}]*transition:\s*none !important/);
  });
});
