/**
 * Brand logo component using the supplied asset.
 * Scope: Presentation only.
 */
import Image from "next/image";
import { ASSETS } from "@/lib/assets";

// The supplied logo has a white background, so it always sits on a white badge (readable in both themes).
export function Logo({ size = 40, withName = true }: { size?: number; withName?: boolean }) {
  const { src, alt } = ASSETS.logo;
  return (
    <span className="inline-flex items-center gap-2.5">
      <Image src={src} alt={withName ? "" : alt} width={size} height={size} priority className="rounded-lg bg-white" />
      {withName && <span className="text-lg font-bold tracking-tight">Dev<span className="text-accent">+</span> Code</span>}
    </span>
  );
}
