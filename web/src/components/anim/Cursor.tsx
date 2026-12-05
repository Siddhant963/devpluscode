/**
 * Desktop-only cursor follower.
 * Scope: Disabled for touch devices and reduced motion; never hides the native cursor.
 */
"use client";
import { useEffect, useRef } from "react";
import { gsap, isFinePointer, prefersReducedMotion } from "@/lib/gsap";

/** Desktop-only follower. The native cursor stays visible, so accessibility, text selection and forms are unaffected. */
export function Cursor() {
  const dot = useRef<HTMLDivElement>(null), ring = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!isFinePointer() || prefersReducedMotion() || !dot.current || !ring.current) return;
    const d = dot.current, r = ring.current;
    gsap.set([d, r], { xPercent: -50, yPercent: -50, opacity: 0 });
    const dx = gsap.quickTo(d, "x", { duration: 0.08 }), dy = gsap.quickTo(d, "y", { duration: 0.08 });
    const rx = gsap.quickTo(r, "x", { duration: 0.35 }), ry = gsap.quickTo(r, "y", { duration: 0.35 });
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      dx(e.clientX); dy(e.clientY); rx(e.clientX); ry(e.clientY);
      gsap.to([d, r], { opacity: 1, duration: 0.2, overwrite: "auto" });
    };
    const over = (e: PointerEvent) => {
      const t = e.target as Element | null;
      const field = t?.closest("input,textarea,select,[contenteditable]");
      const hot = t?.closest("a,button,[role=button],summary");
      const media = t?.closest("img,[data-cursor]");
      gsap.to(r, { opacity: field ? 0 : 1, scale: hot ? 1.9 : media ? 1.4 : 1, duration: 0.25, overwrite: "auto" });
    };
    const leave = () => gsap.to([d, r], { opacity: 0, duration: 0.2 });
    window.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerover", over, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    return () => {
      window.removeEventListener("pointermove", move);
      document.removeEventListener("pointerover", over);
      document.documentElement.removeEventListener("pointerleave", leave);
      gsap.killTweensOf([d, r]);
    };
  }, []);
  return (
    <div aria-hidden className="pointer-events-none fixed left-0 top-0 z-90 hidden [@media(hover:hover)_and_(pointer:fine)]:block">
      <div ref={ring} className="absolute size-9 rounded-full border border-accent/70" />
      <div ref={dot} className="absolute size-1.5 rounded-full bg-accent" />
    </div>
  );
}
