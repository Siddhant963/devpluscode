/**
 * Leadership cards (founders and leads) rendered from lib/assets.
 * Scope: Presentation only.
 */
import Image from "next/image";
import { ASSETS } from "@/lib/assets";
import { TEAM } from "@/lib/content";
import { Reveal } from "./anim/Reveal";
import { Tilt } from "./anim/Interactive";

/** Team grid built from TEAM content. */
export function Leadership() {
  return (
    <Reveal stagger={0.12} className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
      {TEAM.map((m) => {
        const img = ASSETS.team[m.key];
        return (
          <Tilt key={m.key} className="group">
            <article className="card overflow-hidden">
              <div className="relative aspect-square overflow-hidden" data-cursor="media">
                <Image src={img.src} alt={`${m.name}, ${m.role} of Dev+ Code`} width={img.width} height={img.height}
                  sizes="(min-width:1024px) 25vw, (min-width:640px) 50vw, 100vw"
                  className="size-full object-cover transition-transform duration-700 group-hover:scale-105" />
                <div className="absolute inset-x-0 bottom-0 h-1/3 bg-linear-to-t from-black/50 to-transparent" />
                <span className="absolute left-3 top-3 rounded-full border border-white/25 bg-black/45 px-3 py-1 text-xs font-medium text-white backdrop-blur">{m.role}</span>
              </div>
              <div className="p-5">
                <h3 className="text-lg font-semibold">{m.name}</h3>
                {m.bio && <p className="mt-2 text-sm text-muted">{m.bio}</p>}
              </div>
            </article>
          </Tilt>
        );
      })}
    </Reveal>
  );
}
