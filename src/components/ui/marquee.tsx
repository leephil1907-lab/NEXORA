import { cn } from "@/lib/utils";

/**
 * Infinite capability marquee.
 * Edges fade with a mask rather than solid gradient overlays, so the text
 * dissolves into whatever surface it sits on instead of being cut off.
 */
export function Marquee({ items, className }: { items: string[]; className?: string }) {
  const doubled = [...items, ...items];
  return (
    <div
      className={cn("group relative overflow-hidden border-y border-line py-4", className)}
      style={{
        maskImage: "linear-gradient(90deg, transparent, black 7%, black 93%, transparent)",
        WebkitMaskImage: "linear-gradient(90deg, transparent, black 7%, black 93%, transparent)",
      }}
    >
      <div className="flex w-max animate-marquee items-center gap-9 whitespace-nowrap group-hover:[animation-play-state:paused] motion-reduce:animate-none">
        {doubled.map((item, index) => (
          <span key={`${item}-${index}`} className="flex items-center gap-9">
            <span className="font-display text-xs font-semibold uppercase tracking-[0.26em] text-white/45">
              {item}
            </span>
            <span className="h-1 w-1 rounded-full bg-gradient-to-r from-lime to-cyan" />
          </span>
        ))}
      </div>
    </div>
  );
}
