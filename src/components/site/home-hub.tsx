"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import {
  ArrowRight, ArrowUpRight, Boxes, Camera, Clapperboard, Image as ImageIcon, Paintbrush, PanelsTopLeft, Shirt, UserRound,
  Layers, Play, Sparkles, Wand2, Library, ListChecks,
} from "lucide-react";
import { Reveal, StaggerGroup, StaggerItem } from "@/components/site/motion";
import { HeroCanvas } from "@/components/site/hero-canvas";
import { Marquee } from "@/components/ui/marquee";
import { TEMPLATES, templatePreview } from "@/lib/tools/templates";
import { TOOLS } from "@/lib/tools/registry";

type ToolCard = {
  slug: string;
  name: string;
  description: string;
  icon: typeof Boxes;
  badge?: { label: string; tone: "lime" | "cyan" | "amber" };
};

const BADGE_TONES = {
  lime: "border-lime/30 bg-lime/15 text-lime",
  cyan: "border-cyan/30 bg-cyan/15 text-cyan",
  amber: "border-amber/30 bg-amber/15 text-amber",
} as const;

const TOOL_ICONS: Record<string, typeof Boxes> = {
  "text-to-image": Sparkles,
  "image-editor": ImageIcon,
  "style-transfer": Layers,
  "avatar-studio": UserRound,
  "product-photography": Camera,
  "fashion-studio": Shirt,
  "outfit-studio": Shirt,
  "poster-studio": PanelsTopLeft,
  "background-editor": Paintbrush,
  "image-enhancer": Sparkles,
  "text-to-video": Clapperboard,
  "image-to-video": Play,
};

const START_ACTIONS = [
  { href: "/tools/text-to-image", title: "Create an image", detail: "Start from a prompt", icon: ImageIcon, tone: "text-lime bg-lime/10" },
  { href: "/tools/image-editor", title: "Edit an image", detail: "Transform a reference", icon: Wand2, tone: "text-cyan bg-cyan/10" },
  { href: "/tools/text-to-video", title: "Create a video", detail: "Generate from text", icon: Clapperboard, tone: "text-cyan bg-cyan/10" },
  { href: "/tools/image-to-video", title: "Animate a still", detail: "Image to video", icon: Play, tone: "text-amber bg-amber/10" },
];

const WORKSPACE_LINKS = [
  { href: "/workflows", label: "Workflows", detail: "Guided multi-step recipes", icon: Boxes },
  { href: "/cases", label: "Creation cases", detail: "Reusable production briefs", icon: Layers },
  { href: "/characters", label: "Characters", detail: "Private reference profiles", icon: UserRound },
  { href: "/tasks", label: "Task history", detail: "Live jobs and results", icon: ListChecks },
  { href: "/studio/library", label: "Library", detail: "Saved generations", icon: Library },
  { href: "/templates", label: "Templates", detail: "Prompt presets", icon: Sparkles },
];

function ToolTile({ tool }: { tool: ToolCard }) {
  return (
    <Link
      href={`/tools/${tool.slug}`}
      className="group flex h-full min-h-[136px] flex-col rounded-2xl border border-line bg-panel p-4 transition-colors duration-200 hover:border-lime/35"
    >
      <div className="flex items-start justify-between gap-2">
        <span className="grid h-9 w-9 place-items-center rounded-xl border border-white/10 bg-white/[0.03] text-lime transition-colors duration-200 group-hover:border-lime/30 group-hover:bg-lime/10">
          <tool.icon size={16} />
        </span>
        {tool.badge && (
          <span className={`rounded-full border px-2 py-0.5 text-[8px] font-bold uppercase tracking-[0.12em] ${BADGE_TONES[tool.badge.tone]}`}>
            {tool.badge.label}
          </span>
        )}
      </div>
      <h3 className="mt-3 text-[13px] font-semibold text-white">{tool.name}</h3>
      <p className="mt-1 line-clamp-2 flex-1 text-[11px] leading-relaxed text-muted">{tool.description}</p>
      <span className="mt-3 inline-flex items-center gap-1 text-[10px] font-semibold text-lime">
        Open
        <ArrowUpRight size={12} className="transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
      </span>
    </Link>
  );
}

/** Featured order on the hub. Anything not listed keeps its registry order after these. */
const FEATURED_ORDER = [
  "video-audio-studio",
  "text-to-image",
  "image-editor",
  "text-to-video",
  "image-to-video",
  "product-photography",
];

export function HomeHub() {
  const [category, setCategory] = useState<"All" | "Images" | "Video">("All");
  const rank = (slug: string) => {
    const index = FEATURED_ORDER.indexOf(slug);
    return index === -1 ? FEATURED_ORDER.length : index;
  };
  const visibleTools = TOOLS
    .filter((tool) => category === "All" || tool.category === category)
    .sort((a, b) => rank(a.slug) - rank(b.slug))
    .slice(0, 6);
  const cards: ToolCard[] = visibleTools.map((tool) => ({
    slug: tool.slug,
    name: tool.name,
    description: tool.desc,
    icon: TOOL_ICONS[tool.slug] || (tool.category === "Images" ? ImageIcon : Clapperboard),
    badge: tool.badge ? {
      label: tool.badge,
      tone: tool.badge === "Hot" ? "amber" : tool.badge === "Pro" ? "cyan" : "lime",
    } : undefined,
  }));

  return (
    <main className="mx-auto w-full max-w-[1240px] px-4 pb-20 pt-5 sm:px-6 lg:px-8">
      {/* Compact hero — everything below it is a short, direct route to a real page. */}
      <section className="relative overflow-hidden rounded-[1.75rem] border border-line bg-[#121217]">
        <HeroCanvas />
        <div className="pointer-events-none absolute -right-20 -top-28 h-72 w-72 rounded-full bg-lime/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 right-1/3 h-64 w-64 rounded-full bg-cyan/10 blur-3xl" />
        <div className="relative grid gap-7 p-6 sm:p-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,460px)] lg:items-center lg:p-10">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-lime/25 bg-lime/10 px-3 py-1.5 text-[9px] font-bold uppercase tracking-[.2em] text-lime">
              <Sparkles size={12} /> AI image & video studio — 18+
            </p>
            <h1 className="mt-4 max-w-xl font-display text-[2rem] font-bold leading-[1.08] tracking-tight text-white sm:text-[2.75rem]">
              Create cinematic <span className="gradient-text">images and videos</span> from one idea.
            </h1>
            <p className="mt-3 max-w-lg text-sm leading-6 text-muted">
              Pick a tool and go. Every generation is a real job with live status, transparent credits and automatic refunds on failure.
            </p>
            <div className="mt-5 flex flex-wrap gap-2.5">
              <Link href="/studio" className="btn-primary min-h-11 px-5 text-xs">
                <Wand2 size={14} /> Open studio
              </Link>
              <Link href="/tools" className="btn-secondary inline-flex min-h-11 items-center gap-2 rounded-xl border border-line px-5 text-xs font-semibold text-white">
                All {TOOLS.length} tools <ArrowRight size={13} />
              </Link>
            </div>
            <p className="mt-4 text-[10px] font-medium uppercase tracking-[.14em] text-dim">
              {TOOLS.filter((tool) => tool.kind === "image").length} image tools · {TOOLS.filter((tool) => tool.kind === "video").length} video tools · private library
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            {START_ACTIONS.map((action) => (
              <Link
                key={action.href}
                href={action.href}
                className="group flex min-h-[112px] flex-col rounded-2xl border border-white/10 bg-white/[.045] p-3.5 transition hover:border-lime/30 hover:bg-white/[.07]"
              >
                <span className={`grid h-9 w-9 place-items-center rounded-lg ${action.tone}`}><action.icon size={16} /></span>
                <p className="mt-3 text-[11px] font-semibold text-white">{action.title}</p>
                <p className="mt-0.5 text-[10px] leading-relaxed text-muted">{action.detail}</p>
                <ArrowUpRight size={12} className="mt-auto self-end text-lime/70 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </Link>
            ))}
          </div>
        </div>
      </section>

      <Marquee
        className="mt-4 rounded-2xl"
        items={["Text to image", "Image editing", "Portraits", "Product shots", "Fashion concepts", "Poster design", "Cinematic video", "Image to video"]}
      />

      <section className="mt-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-white sm:text-2xl">Featured tools</h2>
            <p className="mt-1 text-xs text-muted">Each tool opens a focused workflow — no model picker, no setup.</p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex gap-1 rounded-xl border border-line bg-panel p-1">
              {(["All", "Images", "Video"] as const).map((item) => (
                <button key={item} type="button" onClick={() => setCategory(item)} aria-pressed={category === item}
                  className={category === item ? "rounded-lg bg-lime/15 px-3 py-1.5 text-[10px] font-semibold text-lime" : "rounded-lg px-3 py-1.5 text-[10px] font-semibold text-muted transition hover:text-white"}>
                  {item}
                </button>
              ))}
            </div>
            <Link href="/tools" className="btn-ghost h-9 px-3 text-[11px]">View all <ArrowRight size={12} /></Link>
          </div>
        </div>
        <StaggerGroup className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map((tool) => (
            <StaggerItem key={tool.slug}><ToolTile tool={tool} /></StaggerItem>
          ))}
        </StaggerGroup>
      </section>

      <section className="mt-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-white sm:text-2xl">Templates</h2>
            <p className="mt-1 text-xs text-muted">Prompt presets that open a real tool, ready to generate.</p>
          </div>
          <Link href="/templates" className="btn-ghost h-9 px-3 text-[11px]">Browse all <ArrowRight size={12} /></Link>
        </div>
        <StaggerGroup className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {TEMPLATES.slice(0, 4).map((template) => {
            const preview = templatePreview(template);
            return (
            <StaggerItem key={template.id}>
              <Link
                href={`/tools/${template.tool}?prompt=${encodeURIComponent(template.prompt)}`}
                className="group flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-panel transition-colors duration-200 hover:border-lime/35"
              >
                <div className="relative aspect-[16/9] overflow-hidden bg-ink">
                  {preview && (
                    <Image
                      src={preview}
                      alt={`${template.name} sample preview`}
                      fill
                      sizes="(min-width: 1280px) 25vw, (min-width: 640px) 50vw, 100vw"
                      className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                    />
                  )}
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/90 via-ink/10 to-transparent" />
                  <span className="absolute left-3 top-3 rounded-full border border-white/10 bg-ink/70 px-2 py-0.5 text-[8px] font-bold uppercase tracking-[0.12em] text-white/80 backdrop-blur-sm">
                    {template.category}
                  </span>
                  {template.badge && (
                    <span className={`absolute right-3 top-3 rounded-full border px-2 py-0.5 text-[8px] font-bold uppercase tracking-[0.12em] backdrop-blur-sm ${BADGE_TONES[template.badge === "Hot" ? "amber" : template.badge === "Pro" ? "cyan" : "lime"]}`}>
                      {template.badge}
                    </span>
                  )}
                </div>
                <div className="flex flex-1 flex-col p-4">
                  <h3 className="text-[13px] font-semibold text-white">{template.name}</h3>
                  <p className="mt-1 line-clamp-2 flex-1 text-[11px] leading-relaxed text-muted">{template.prompt}</p>
                  <span className="mt-2.5 inline-flex items-center gap-1 text-[10px] font-semibold text-lime">
                    Try it <ArrowUpRight size={11} className="transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </span>
                </div>
              </Link>
            </StaggerItem>
            );
          })}
        </StaggerGroup>
      </section>

      <Reveal className="mt-8">
        <h2 className="font-display text-xl font-bold text-white sm:text-2xl">Your workspace</h2>
        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
          {WORKSPACE_LINKS.map((item) => (
            <Link key={item.href} href={item.href} className="group rounded-2xl border border-line bg-panel p-4 transition hover:border-lime/30">
              <item.icon size={17} className="text-lime" />
              <p className="mt-2.5 text-[11px] font-semibold text-white">{item.label}</p>
              <p className="mt-0.5 text-[10px] leading-relaxed text-muted">{item.detail}</p>
            </Link>
          ))}
        </div>
      </Reveal>
    </main>
  );
}
