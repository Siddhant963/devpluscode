/**
 * Horizontally scrolling rail with drag, arrow buttons and keyboard support.
 * Scope: Presentation only.
 */
"use client";
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

/** Horizontal card rail: native scroll and snap (touch, trackpad, arrow keys when focused),
 *  plus mouse drag-to-scroll and arrow buttons. Vertical page scrolling is never hijacked. */
export function HorizontalScroller({ children, label, className = "" }: { children: React.ReactNode; label: string; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({ start: true, end: false });

  useEffect(() => {
    const el = ref.current; if (!el) return;
    const update = () => setEdge({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 8 });
    update();
    el.addEventListener("scroll", update, { passive: true });
    const ro = new ResizeObserver(update); ro.observe(el);

    let down = false, startX = 0, startLeft = 0, moved = false;
    const pd = (e: PointerEvent) => { if (e.pointerType !== "mouse") return; down = true; moved = false; startX = e.clientX; startLeft = el.scrollLeft; };
    const pm = (e: PointerEvent) => {
      if (!down) return;
      const dx = e.clientX - startX;
      if (Math.abs(dx) > 5) { moved = true; el.style.scrollSnapType = "none"; el.style.scrollBehavior = "auto"; el.style.cursor = "grabbing"; }
      if (moved) el.scrollLeft = startLeft - dx;
    };
    const pu = () => { down = false; el.style.scrollSnapType = ""; el.style.scrollBehavior = ""; el.style.cursor = ""; };
    const click = (e: Event) => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } };
    el.addEventListener("pointerdown", pd); window.addEventListener("pointermove", pm); window.addEventListener("pointerup", pu);
    el.addEventListener("click", click, true);
    return () => {
      el.removeEventListener("scroll", update); ro.disconnect();
      el.removeEventListener("pointerdown", pd); window.removeEventListener("pointermove", pm); window.removeEventListener("pointerup", pu);
      el.removeEventListener("click", click, true);
    };
  }, []);

  const by = (dir: 1 | -1) => ref.current?.scrollBy({ left: dir * Math.max(280, ref.current.clientWidth * 0.8), behavior: "smooth" });
  return (
    <div className={`relative ${className}`} data-cursor="drag">
      <div ref={ref} role="region" aria-label={label} tabIndex={0}
        className="no-scrollbar flex snap-x snap-mandatory gap-5 overflow-x-auto scroll-smooth px-1 py-3 focus-visible:outline-2 focus-visible:outline-accent *:shrink-0 *:snap-start">
        {children}
      </div>
      <div className="mt-3 flex justify-end gap-2">
        <button className="btn-ghost !p-2" onClick={() => by(-1)} disabled={edge.start} aria-label={`Scroll ${label} left`}><ChevronLeft size={18} aria-hidden /></button>
        <button className="btn-ghost !p-2" onClick={() => by(1)} disabled={edge.end} aria-label={`Scroll ${label} right`}><ChevronRight size={18} aria-hidden /></button>
      </div>
    </div>
  );
}
