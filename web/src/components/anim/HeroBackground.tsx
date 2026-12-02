"use client";
import dynamic from "next/dynamic";
// Three.js lives in its own chunk and loads only in the browser.
const HeroScene = dynamic(() => import("./HeroScene"), { ssr: false });
export function HeroBackground() { return <HeroScene />; }
