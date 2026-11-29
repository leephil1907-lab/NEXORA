import { useId } from "react";
import { cn } from "@/lib/utils";

/**
 * NEXORA brand mark — a cut-gem prism (liquid-glass) carrying a bold N,
 * with a gold spark glint. Midnight atelier palette: gold #e8c285 →
 * orchid #c9a2e8 → iris #a78bfa.
 */
export function LogoMark({ className }: { className?: string }) {
  const raw = useId();
  const gid = `nexora-${raw.replace(/[^a-zA-Z0-9]/g, "")}`;
  const sheen = `${gid}-sheen`;
  return (
    <svg viewBox="0 0 48 48" fill="none" className={cn("h-9 w-9", className)} aria-hidden>
      <defs>
        <linearGradient id={gid} x1="8" y1="5" x2="41" y2="43" gradientUnits="userSpaceOnUse">
          <stop stopColor="#e8c285" />
          <stop offset="0.52" stopColor="#c9a2e8" />
          <stop offset="1" stopColor="#a78bfa" />
        </linearGradient>
        <linearGradient id={sheen} x1="6" y1="4" x2="42" y2="44" gradientUnits="userSpaceOnUse">
          <stop stopColor="#ffffff" stopOpacity="0.26" />
          <stop offset="0.5" stopColor="#ffffff" stopOpacity="0.03" />
          <stop offset="1" stopColor="#a78bfa" stopOpacity="0.16" />
        </linearGradient>
      </defs>
      {/* gem body */}
      <path
        d="M24 2.6 42.6 13.3v21.4L24 45.4 5.4 34.7V13.3L24 2.6Z"
        fill="#120e22"
        stroke={`url(#${gid})`}
        strokeWidth="1.7"
      />
      <path
        d="M24 2.6 42.6 13.3v21.4L24 45.4 5.4 34.7V13.3L24 2.6Z"
        fill={`url(#${sheen})`}
      />
      {/* cut facets */}
      <path d="M24 2.6v42.8M5.4 13.3 42.6 34.7M42.6 13.3 5.4 34.7" stroke="#ffffff" strokeOpacity="0.09" strokeWidth="0.8" />
      <path
        d="M24 9.4 36.8 16.8v14.8L24 39 11.2 31.6V16.8L24 9.4Z"
        stroke={`url(#${gid})`}
        strokeOpacity="0.38"
        strokeWidth="0.9"
        fill="none"
      />
      {/* bold N */}
      <path
        d="M18.4 30.6V17.4l11.2 13.2V17.4"
        stroke={`url(#${gid})`}
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      {/* spark glint */}
      <path
        d="M38.6 7.2l1.15 2.95 2.95 1.15-2.95 1.15-1.15 2.95-1.15-2.95-2.95-1.15 2.95-1.15z"
        fill="#e8c285"
      />
    </svg>
  );
}

/** Standalone symbol (gem + N + spark) for tight spaces and brand assets. */
export function LogoSymbol({ className }: { className?: string }) {
  return <LogoMark className={cn("h-7 w-7", className)} />;
}

export function Logo({ className, compact = false }: { className?: string; compact?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark />
      {!compact && (
        <span className="font-display text-lg font-extrabold tracking-[0.02em]">
          NEXORA
          <span className="bg-gradient-to-r from-[#e8c285] via-[#c9a2e8] to-[#a78bfa] bg-clip-text text-transparent"> AI</span>
        </span>
      )}
    </span>
  );
}
