"use client";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

if (typeof window !== "undefined") gsap.registerPlugin(ScrollTrigger);

export { gsap, ScrollTrigger };
export const prefersReducedMotion = () => typeof window !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
export const isFinePointer = () => typeof window !== "undefined" && matchMedia("(hover: hover) and (pointer: fine)").matches;
/** Heuristic for weak devices: touch-first or few CPU cores. Used to simplify heavy effects. */
export const isLowPower = () => typeof navigator !== "undefined" && (!isFinePointer() || (navigator.hardwareConcurrency ?? 8) <= 4);
