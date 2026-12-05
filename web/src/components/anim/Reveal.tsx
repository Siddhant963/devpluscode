/**
 * Scroll-triggered reveal wrapper.
 * Scope: Renders content visible without animation under reduced motion.
 */
"use client";
import { useEffect, useRef } from "react";
import { gsap, prefersReducedMotion } from "@/lib/gsap";

/** Fades/slides children in once when scrolled into view. Content is in the HTML (crawlable) and
 *  stays fully visible if JS or animation is unavailable. Pass `stagger` to animate direct children in sequence. */
export function Reveal({ children, className, stagger, delay = 0, y = 28 }: {
  children: React.ReactNode; className?: string; stagger?: number; delay?: number; y?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.from(stagger ? el.children : el, {
        opacity: 0, y, duration: 0.8, ease: "power3.out", delay, stagger: stagger ?? 0,
        scrollTrigger: { trigger: el, start: "top 88%", once: true },
      });
    }, el);
    return () => ctx.revert(); // kills tweens and ScrollTriggers: no duplicates on route change
  }, [stagger, delay, y]);
  return <div ref={ref} className={className}>{children}</div>;
}
