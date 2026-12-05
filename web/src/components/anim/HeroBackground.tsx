/**
 * Client-side wrapper that lazy-loads the Three.js hero scene.
 *
 * Responsibilities: import `HeroScene` dynamically with SSR disabled so Three.js stays out of the server render
 * and the initial bundle.
 * Deliberately does NOT render any scene logic itself (see HeroScene.tsx).
 */
"use client";
import dynamic from "next/dynamic";
// Three.js lives in its own chunk and loads only in the browser.
const HeroScene = dynamic(() => import("./HeroScene"), { ssr: false });
/** Hero 3D background (client-only, lazy). */
export function HeroBackground() { return <HeroScene />; }
