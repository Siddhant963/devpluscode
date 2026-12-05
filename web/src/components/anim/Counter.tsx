/**
 * Animated number counter that runs once when scrolled into view.
 * Scope: Shows the final value immediately under reduced motion.
 */
"use client";
import { useEffect, useRef } from "react";
import { gsap, prefersReducedMotion } from "@/lib/gsap";

/** Counts up when visible. The final value is server-rendered, so crawlers and no-JS users see it. */
export function Counter({ value }: { value: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current, m = value.match(/^(\d+)(.*)$/);
    if (!el || !m || prefersReducedMotion()) return;
    const end = Number(m[1]), state = { n: 0 };
    const ctx = gsap.context(() => {
      gsap.to(state, {
        n: end, duration: 1.6, ease: "power2.out",
        onUpdate: () => { el.textContent = Math.round(state.n) + m[2]; },
        scrollTrigger: { trigger: el, start: "top 90%", once: true },
      });
    }, el);
    return () => { ctx.revert(); el.textContent = value; };
  }, [value]);
  return <span ref={ref}>{value}</span>;
}
