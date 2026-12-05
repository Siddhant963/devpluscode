/**
 * Event "type" (what the admin picks) and its mapping to the legacy "category" (what filters and SEO use).
 *
 * Responsibilities: the list of types and the pure type -> category rule (docs/REQUIREMENTS.md A5, ADR-9).
 * Deliberately does NOT import mongoose or zod, so both the model and the input schemas can share it.
 */

export const EVENT_TYPES = ["event", "workshop"] as const;
export type EventType = (typeof EVENT_TYPES)[number];

/**
 * Derives the legacy category from the type so existing category filters keep working.
 * @param type the event type.
 * @returns "workshop" for workshops, "technology" for everything else.
 */
export function categoryForType(type: EventType): "workshop" | "technology" {
  return type === "workshop" ? "workshop" : "technology";
}
