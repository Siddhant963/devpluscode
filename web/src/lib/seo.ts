import type { Metadata } from "next";
import { SITE } from "./site";
import { ASSETS } from "./assets";
import { TEAM } from "./content";

/** Public base URL (no trailing slash). Set APP_URL to the real domain in production. */
const PROD_URL = "https://www.devpluscode.com";
export const siteUrl = () =>
  (process.env.APP_URL || (process.env.NODE_ENV === "production" ? PROD_URL : "http://localhost:3000")).replace(/\/$/, "");
export const abs = (path: string) => `${siteUrl()}${path.startsWith("/") ? path : `/${path}`}`;

/** Indexing is ON by default for any real (non-localhost) APP_URL. Set SEO_INDEXING=false to block crawlers (e.g. staging). */
export const indexingAllowed = () => process.env.SEO_INDEXING !== "false" && !/localhost|127\.0\.0\.1/.test(siteUrl());

// TODO: replace with a designed 1200x630 social image; the supplied logo is only 200x200.
export const DEFAULT_OG = { url: abs(ASSETS.logo.src), width: ASSETS.logo.width, height: ASSETS.logo.height, alt: ASSETS.logo.alt };

export function buildMetadata(o: { title: string; description: string; path: string; image?: string; noindex?: boolean; type?: "website" | "article" }): Metadata {
  const image = o.image ? { url: o.image, alt: o.title } : DEFAULT_OG;
  return {
    title: o.title,
    description: o.description,
    alternates: { canonical: abs(o.path) },
    robots: o.noindex ? { index: false, follow: false } : undefined,
    openGraph: { title: o.title, description: o.description, url: abs(o.path), siteName: SITE.name, type: o.type ?? "website", locale: "en_IN", images: [image] },
    twitter: { card: "summary", title: o.title, description: o.description, images: [image.url] },
  };
}

/* ---------- JSON-LD builders (only real, supplied facts) ---------- */
export const organizationLd = () => ({
  "@context": "https://schema.org",
  "@type": "Organization",
  "@id": abs("/#organization"),
  name: SITE.name,
  slogan: SITE.tagline,
  url: abs("/"),
  logo: abs(ASSETS.logo.src),
  foundingDate: "2022",
  description: "A technology, innovation and developer community from Jabalpur, Madhya Pradesh, India.",
  address: { "@type": "PostalAddress", addressLocality: "Jabalpur", addressRegion: "Madhya Pradesh", addressCountry: "IN" },
  sameAs: [SITE.instagram, SITE.linkedin],
  // Founders are listed as people; no street address is published because none was supplied.
  founder: TEAM.filter((m) => m.role === "Founder").map((m) => ({ "@type": "Person", name: m.name })),
});

export const websiteLd = () => ({
  "@context": "https://schema.org", "@type": "WebSite", "@id": abs("/#website"),
  name: SITE.name, url: abs("/"), publisher: { "@id": abs("/#organization") }, inLanguage: "en-IN",
});

export const breadcrumbLd = (items: { name: string; path: string }[]) => ({
  "@context": "https://schema.org", "@type": "BreadcrumbList",
  itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: abs(it.path) })),
});

export const personLd = (m: (typeof TEAM)[number]) => ({
  "@context": "https://schema.org", "@type": "Person", name: m.name, jobTitle: `${m.role}, ${SITE.name}`,
  image: abs(ASSETS.team[m.key].src), worksFor: { "@id": abs("/#organization") },
});

type EventDoc = {
  slug: string; title: string; description: string; startsAt: string | Date; endsAt?: string | Date | null;
  mode: "online" | "offline" | "hybrid"; venue?: string; coverImage?: string; status?: string;
};
/** Event schema. For online/hybrid events the location is the public event page, never a private meeting link. */
export function eventLd(e: EventDoc) {
  const url = abs(`/events/${e.slug}`);
  const virtual = { "@type": "VirtualLocation", url };
  const place = e.venue ? { "@type": "Place", name: e.venue, address: e.venue } : undefined;
  const location = e.mode === "online" ? virtual : e.mode === "offline" ? place : [place, virtual].filter(Boolean);
  return {
    "@context": "https://schema.org", "@type": "Event",
    name: e.title, description: e.description.slice(0, 500), url,
    startDate: new Date(e.startsAt).toISOString(),
    ...(e.endsAt ? { endDate: new Date(e.endsAt).toISOString() } : {}),
    eventStatus: "https://schema.org/EventScheduled",
    eventAttendanceMode: e.mode === "online" ? "https://schema.org/OnlineEventAttendanceMode"
      : e.mode === "offline" ? "https://schema.org/OfflineEventAttendanceMode" : "https://schema.org/MixedEventAttendanceMode",
    ...(location ? { location } : {}),
    image: [e.coverImage ? abs(e.coverImage) : abs(ASSETS.logo.src)],
    organizer: { "@type": "Organization", name: SITE.name, url: abs("/") },
  };
}
