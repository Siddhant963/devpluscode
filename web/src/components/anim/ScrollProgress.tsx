/**
 * Thin page scroll-progress bar.
 * Scope: Disabled under reduced motion.
 */
"use client";
import { useEffect, useRef } from "react";
import { gsap, prefersReducedMotion } from "@/lib/gsap";

/** Thin scroll progress bar; disabled under reduced motion. */
export function ScrollProgress() {
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!bar.current || prefersReducedMotion()) return;
    const t = gsap.to(bar.current, { scaleX: 1, ease: "none", scrollTrigger: { start: 0, end: "max", scrub: 0.2 } });
    return () => { t.scrollTrigger?.kill(); t.kill(); };
  }, []);
  return <div ref={bar} aria-hidden className="fixed inset-x-0 top-0 z-80 h-0.5 origin-left scale-x-0 bg-linear-to-r from-accent via-accent-2 to-accent-3" />;
}
