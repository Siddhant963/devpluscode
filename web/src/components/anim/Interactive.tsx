/**
 * Pointer-driven effects (Magnetic, Tilt) for desktop.
 * Scope: No-ops for touch and reduced motion.
 */
"use client";
import { useRef } from "react";
import { gsap, isFinePointer, prefersReducedMotion } from "@/lib/gsap";

const enabled = () => isFinePointer() && !prefersReducedMotion();

/** Pulls its child slightly toward the pointer. Desktop only. */
export function Magnetic({ children, strength = 0.25 }: { children: React.ReactNode; strength?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  return (
    <span ref={ref} className="inline-block"
      onPointerMove={(e) => {
        if (!enabled() || !ref.current) return;
        const r = ref.current.getBoundingClientRect();
        gsap.to(ref.current, { x: (e.clientX - r.left - r.width / 2) * strength, y: (e.clientY - r.top - r.height / 2) * strength, duration: 0.3, overwrite: "auto" });
      }}
      onPointerLeave={() => ref.current && gsap.to(ref.current, { x: 0, y: 0, duration: 0.5, ease: "elastic.out(1,0.5)" })}>
      {children}
    </span>
  );
}

/** Subtle 3D tilt toward the pointer. Desktop only. */
export function Tilt({ children, className, max = 6 }: { children: React.ReactNode; className?: string; max?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  return (
    <div ref={ref} className={className}
      onPointerMove={(e) => {
        if (!enabled() || !ref.current) return;
        const r = ref.current.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
        gsap.to(ref.current, { transformPerspective: 900, rotationY: px * max * 2, rotationX: -py * max * 2, duration: 0.4, overwrite: "auto" });
      }}
      onPointerLeave={() => ref.current && gsap.to(ref.current, { rotationX: 0, rotationY: 0, duration: 0.6 })}>
      {children}
    </div>
  );
}
