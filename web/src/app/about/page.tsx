/**
 * Public /about page: community story and leadership.
 * Scope: Static content only; no data fetching.
 */
import { Leadership } from "@/components/Leadership";
import { Reveal } from "@/components/anim/Reveal";
import { HISTORY, TEAM } from "@/lib/content";
import { buildMetadata, personLd } from "@/lib/seo";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";

export const metadata = buildMetadata({ title: "About Dev+ Code: Our Story, Founders & Journey", path: "/about", description: "Dev+ Code is a developer and technology community started in 2022 at Shri Ram Group of Institutions, Jabalpur. Meet our founders and see our journey." });

/** About page (server component). */
export default function About() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12">
      <Breadcrumbs items={[{ name: "About", path: "/about" }]} />
      <JsonLd data={TEAM.map(personLd)} />
      <h1 className="text-4xl font-bold">About <span className="gradient-text">Dev+ Code</span></h1>
      <p className="mt-4 max-w-2xl text-muted">Started in 2022 at Shri Ram Group of Institutions, Jabalpur, Dev+ Code connects students and developers across India through workshops, hackathons and events.</p>

      <h2 className="mt-14 mb-6 text-2xl font-semibold">Leadership</h2>
      <Leadership />

      <h2 className="mt-16 text-2xl font-semibold">Our journey</h2>
      <Reveal stagger={0.1}>
        <ol className="mt-6 space-y-5 border-l border-border pl-6">
          {HISTORY.map((h) => (
            <li key={h.title} className="relative">
              <span className="absolute -left-7.75 top-1.5 size-2.5 rounded-full bg-accent" />
              <div className="font-medium">{h.title}{h.year && <span className="ml-2 text-sm text-accent">{h.year}</span>}</div>
              <p className="text-sm text-muted">{h.text}</p>
            </li>
          ))}
        </ol>
      </Reveal>
    </div>
  );
}
