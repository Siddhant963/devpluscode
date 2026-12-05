/**
 * Dark/light/system theme switch persisted in localStorage.
 * Scope: Initial theme is applied by the no-flash script in the root layout.
 */
"use client";
import { useEffect, useSyncExternalStore } from "react";
import { Monitor, Moon, Sun } from "lucide-react";

type Pref = "system" | "light" | "dark";
const ORDER: Pref[] = ["system", "light", "dark"];
const EVT = "dpc-theme";

/** Applies a theme preference to <html> and persists it. @param pref "system" | "light" | "dark". Side effect: DOM + localStorage. */
export function applyTheme(pref: Pref) {
  const dark = pref === "dark" || (pref === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
}
function read(): Pref { try { return (localStorage.getItem("theme") as Pref) || "system"; } catch { return "system"; } }
function subscribe(cb: () => void) {
  addEventListener(EVT, cb); addEventListener("storage", cb);
  return () => { removeEventListener(EVT, cb); removeEventListener("storage", cb); };
}

/** Button cycling system -> light -> dark. Client component. */
export function ThemeToggle() {
  const pref = useSyncExternalStore(subscribe, read, () => "system" as Pref);

  useEffect(() => { // follow OS changes while on "system"
    const mq = matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => { if (read() === "system") applyTheme("system"); };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  function next() {
    const n = ORDER[(ORDER.indexOf(pref) + 1) % ORDER.length];
    try { localStorage.setItem("theme", n); } catch { /* storage blocked */ }
    const root = document.documentElement;
    root.classList.add("theme-anim"); applyTheme(n);
    dispatchEvent(new Event(EVT));
    setTimeout(() => root.classList.remove("theme-anim"), 400);
  }
  const Icon = pref === "light" ? Sun : pref === "dark" ? Moon : Monitor;
  return (
    <button onClick={next} className="btn-ghost !px-3" aria-label={`Theme: ${pref}. Click to change`} title={`Theme: ${pref}`}>
      <Icon size={18} aria-hidden />
    </button>
  );
}
