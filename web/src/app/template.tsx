/**
 * Root template: wraps every page in a React <ViewTransition> for a short crossfade between routes.
 *
 * Why a template and not the layout: layouts persist across navigations so enter/exit never fire there, while a
 * template gets a fresh key per navigation (Next docs: view-transitions guide). Navigations are React Transitions,
 * so no extra wiring is needed. Reduced motion is handled in globals.css (::view-transition-* animation: none).
 * Deliberately does NOT add directional or shared-element transitions.
 */
import { ViewTransition } from "react";

/** @param props.children the page (and nested layouts) being rendered. */
export default function Template({ children }: { children: React.ReactNode }) {
  return <ViewTransition default="auto">{children}</ViewTransition>;
}
