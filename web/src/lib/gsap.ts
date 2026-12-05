/**
 * Single GSAP entry point: registers plugins once and exposes motion-preference helpers.
 * Scope: Client-only.
 */
"use client";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

if (typeof window !== "undefined") gsap.registerPlugin(ScrollTrigger);

export { gsap, ScrollTrigger };
/** True when the user asked the OS for reduced motion; false during SSR. Animations must be skipped when true. */
export const prefersReducedMotion = () => typeof window !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
/** True on devices with hover and a precise pointer (mouse); false on touch and during SSR. */
export const isFinePointer = () => typeof window !== "undefined" && matchMedia("(hover: hover) and (pointer: fine)").matches;
/** Heuristic for weak devices: touch-first or few CPU cores. Used to simplify heavy effects. */
export const isLowPower = () => typeof navigator !== "undefined" && (!isFinePointer() || (navigator.hardwareConcurrency ?? 8) <= 4);
