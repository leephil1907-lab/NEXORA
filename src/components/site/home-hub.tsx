"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowRight, ArrowUpRight, Boxes, Camera, Clapperboard, Image as ImageIcon, Paintbrush, PanelsTopLeft, Shirt, UserRound,
  Layers, Play, Sparkles, Wand2,
} from "lucide-react";
import { HoverLift, Reveal, StaggerGroup, StaggerItem } from "@/components/site/motion";
import { TEMPLATES } from "@/lib/tools/templates";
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

function ToolCardGrid({ tools }: { tools: ToolCard[] }) {
  return (
    <StaggerGroup className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {tools.map((tool) => (
        <StaggerItem key={tool.slug}>
          <HoverLift>
            <Link
              href={`/tools/${tool.slug}`}
              className="group flex h-full flex-col rounded-2xl border border-line bg-panel p-5 transition-colors duration-200 hover:border-lime/35"
            >
              <div className="flex items-start justify-between">
                <div className="grid h-11 w-11 place-items-center rounded-xl border border-white/10 bg-white/[0.03] text-lime transition-colors duration-200 group-hover:border-lime/30 group-hover:bg-lime/10">
                  <tool.icon size={18} />
                </div>
                {tool.badge && (
                  <span className={`rounded-full border px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.12em] ${BADGE_TONES[tool.badge.tone]}`}>
                    {tool.badge.label}
                  </span>
                )}
              </div>
              <h3 className="mt-4 text-base font-semibold text-white">{tool.name}</h3>
              <p className="mt-1.5 flex-1 text-xs leading-relaxed text-muted">{tool.description}</p>
              <span className="mt-4 inline-flex items-center gap-1.5 text-[11px] font-semibold text-lime">
                Open tool
                <ArrowUpRight size={13} className="transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </span>
            </Link>
          </HoverLift>
        </StaggerItem>
      ))}
    </StaggerGroup>
  );
}

function TemplatesRail() {
  const presets = TEMPLATES.slice(0, 4);
  return (
    <section className="pt-10">
      <Reveal>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-xl font-semibold text-white">
              <Layers size={18} className="text-lime" /> Templates
            </h2>
            <p className="mt-1 text-sm text-muted">Prompt presets that open real tools — ready to generate.</p>
          </div>
          <Link href="/templates" className="btn-ghost h-9 px-4 text-[11px]">
            Browse all templates <ArrowRight size={13} />
          </Link>
        </div>
      </Reveal>
      <StaggerGroup className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {presets.map((template) => (
          <StaggerItem key={template.id}>
            <HoverLift>
              <Link
                href={`/tools/${template.tool}?prompt=${encodeURIComponent(template.prompt)}`}
                className="group flex h-full flex-col rounded-2xl border border-line bg-panel p-5 transition-colors duration-200 hover:border-lime/35"
              >
                <div className="flex items-center justify-between">
                  <span className="rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.12em] text-white/70">
                    {template.category}
                  </span>
                  {template.badge && (
                    <span className={`rounded-full border px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.12em] ${BADGE_TONES[template.badge === "Hot" ? "amber" : template.badge === "Pro" ? "cyan" : "lime"]}`}>
                      {template.badge}
                    </span>
                  )}
                </div>
                <h3 className="mt-3.5 text-sm font-semibold text-white">{template.name}</h3>
                <p className="mt-1.5 line-clamp-2 flex-1 text-[11px] leading-relaxed text-muted">{template.prompt}</p>
                <span className="mt-3 inline-flex items-center gap-1.5 text-[11px] font-semibold text-lime">
                  Try template
                  <ArrowUpRight size={12} className="transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </span>
              </Link>
            </HoverLift>
          </StaggerItem>
        ))}
      </StaggerGroup>
    </section>
  );
}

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

export function HomeHub() {
  const [category, setCategory] = useState<"All" | "Images" | "Video">("All");
  const visibleTools = TOOLS.filter((tool) => category === "All" || tool.category === category);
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
    <>
      <main className="mx-auto w-full max-w-[1480px] px-4 pb-28 pt-6 sm:px-6 lg:px-8">
        <section className="relative overflow-hidden rounded-[2rem] border border-line bg-[#121217]">
          <div className="pointer-events-none absolute -right-20 -top-28 h-80 w-80 rounded-full bg-lime/10 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-32 right-1/3 h-72 w-72 rounded-full bg-cyan/10 blur-3xl" />
          <div className="relative grid gap-8 p-6 sm:p-9 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-center lg:p-12">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full border border-lime/25 bg-lime/10 px-3 py-1.5 text-[9px] font-bold uppercase tracking-[.2em] text-lime">
                <Sparkles size={12} /> AI image & video studio — 18+
              </p>
              <h1 className="mt-5 max-w-3xl font-display text-[2.15rem] font-bold leading-tight tracking-tight text-white sm:text-5xl lg:text-[3.6rem]">
                Create cinematic images and videos from a single idea.
                
              </h1>
              <p className="mt-4 max-w-2xl text-sm leading-7 text-muted sm:text-base">
                Generate high-quality visuals, edit images, animate photos, and bring prompts to life — all in one credit-based studio.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link href="/studio" className="btn-primary h-11 px-5 text-xs">
                  <Wand2 size={14} /> Start creating <ArrowRight size={14} />
                </Link>
                <Link href="/templates" className="btn-ghost h-11 px-5 text-xs">
                  <Layers size={14} /> Browse templates
                </Link>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Link href="/tools/text-to-image" className="group rounded-2xl border border-white/10 bg-white/[.045] p-4 transition hover:border-lime/30 hover:bg-white/[.07]">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-lime/10 text-lime"><ImageIcon size={18}/></span>
                <p className="mt-4 text-xs font-semibold text-white">Create an image</p>
                <p className="mt-1 text-[10px] leading-relaxed text-muted">Start from a prompt</p>
                <ArrowUpRight size={14} className="mt-4 text-lime transition-transform group-hover:translate-x-1"/>
              </Link>
              <Link href="/tools/image-editor" className="group rounded-2xl border border-white/10 bg-white/[.045] p-4 transition hover:border-lime/30 hover:bg-white/[.07]">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-cyan/10 text-cyan"><Wand2 size={18}/></span>
                <p className="mt-4 text-xs font-semibold text-white">Edit an image</p>
                <p className="mt-1 text-[10px] leading-relaxed text-muted">Transform a reference</p>
                <ArrowUpRight size={14} className="mt-4 text-lime transition-transform group-hover:translate-x-1"/>
              </Link>
              <Link href="/tools/text-to-video" className="group rounded-2xl border border-white/10 bg-white/[.045] p-4 transition hover:border-lime/30 hover:bg-white/[.07]">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-cyan/10 text-cyan"><Clapperboard size={18}/></span>
                <p className="mt-4 text-xs font-semibold text-white">Create a video</p>
                <p className="mt-1 text-[10px] leading-relaxed text-muted">Generate from text</p>
                <ArrowUpRight size={14} className="mt-4 text-lime transition-transform group-hover:translate-x-1"/>
              </Link>
              <Link href="/tools/image-to-video" className="group rounded-2xl border border-white/10 bg-white/[.045] p-4 transition hover:border-lime/30 hover:bg-white/[.07]">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-amber/10 text-amber"><Play size={18}/></span>
                <p className="mt-4 text-xs font-semibold text-white">Animate a still</p>
                <p className="mt-1 text-[10px] leading-relaxed text-muted">Image to video</p>
                <ArrowUpRight size={14} className="mt-4 text-lime transition-transform group-hover:translate-x-1"/>
              </Link>
            </div>
          </div>
        </section>

        <section aria-label="Available creative workflows" className="mt-5 grid grid-cols-3 gap-3">
          {[
            { label: "Creative tools", value: TOOLS.length },
            { label: "Image tools", value: TOOLS.filter((tool) => tool.kind === "image").length },
            { label: "Video tools", value: TOOLS.filter((tool) => tool.kind === "video").length },
          ].map((stat) => (
            <div key={stat.label} className="rounded-2xl border border-line bg-panel/80 px-4 py-4 sm:px-5">
              <p className="font-display text-2xl font-extrabold text-white sm:text-3xl">{stat.value}</p>
              <p className="mt-1 text-[10px] font-semibold text-muted sm:text-xs">{stat.label}</p>
            </div>
          ))}
        </section>

        <section className="mt-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[9px] font-bold uppercase tracking-[.22em] text-lime">Explore NEXORA</p>
              <h2 className="mt-2 font-display text-2xl font-bold text-white sm:text-3xl">Choose your creative tool</h2>
              <p className="mt-1.5 text-xs text-muted">Each tool opens its own focused workflow. No model picker or extra setup.</p>
            </div>
            <div className="flex gap-1.5 rounded-xl border border-line bg-panel p-1">
              {(["All", "Images", "Video"] as const).map((item) => (
                <button key={item} type="button" onClick={() => setCategory(item)} aria-pressed={category === item}
                  className={category === item ? "rounded-lg bg-lime/15 px-3.5 py-2 text-[10px] font-semibold text-lime" : "rounded-lg px-3.5 py-2 text-[10px] font-semibold text-muted transition hover:text-white"}>
                  {item}
                </button>
              ))}
            </div>
          </div>
          <div className="mt-5"><ToolCardGrid tools={cards} /></div>
        </section>

        <section className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 rounded-2xl border border-line bg-panel/70 px-5 py-4 text-[11px] font-medium text-muted">
          <span>Credit-based pricing</span><span className="text-violet-400">•</span><span>Failed jobs refunded</span><span className="text-violet-400">•</span><span>18+ only</span><span className="text-violet-400">•</span><span>Secure generation</span>
        </section>

        <TemplatesRail />



        <section className="mt-12">
          <p className="eyebrow">Simple workflow</p>
          <h2 className="mt-2 font-display text-2xl font-bold text-white sm:text-3xl">From idea to finished visual.</h2>
          <div className="mt-5 grid gap-3 md:grid-cols-3">
            {[["01","Choose a tool","Select image or video generation."],["02","Describe your idea","Write a prompt or start from a template."],["03","Generate and download","Track progress, review the result, and save or export it."]].map(([n,title,desc]) => <div key={n} className="rounded-2xl border border-line bg-panel p-5"><span className="font-display text-sm font-bold text-violet-400">{n}</span><h3 className="mt-3 text-sm font-semibold text-white">{title}</h3><p className="mt-1.5 text-xs leading-relaxed text-muted">{desc}</p></div>)}
          </div>
        </section>

        <section className="mt-12 rounded-[1.75rem] border border-line bg-panel p-6 sm:p-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div><p className="eyebrow">Transparent credits</p><h2 className="mt-2 font-display text-2xl font-bold text-white">Simple credit-based pricing</h2><p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">Pricing is being finalized while payment processing and generation rates are verified. NEXORA will show the exact credit estimate before each generation.</p></div>
            <span className="rounded-full border border-amber-400/25 bg-amber-400/10 px-3 py-1.5 text-[10px] font-semibold text-amber-300">Pricing coming soon</span>
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            {[["Starter pack","For trying the studio"],["Creator pack","For regular creative work"],["Studio pack","For higher-volume projects"]].map(([name,desc]) => <div key={name} className="rounded-xl border border-line bg-black/15 p-4"><h3 className="text-sm font-semibold text-white">{name}</h3><p className="mt-1 text-xs text-muted">{desc}</p><p className="mt-3 text-xs font-semibold text-violet-300">Details coming soon</p></div>)}
          </div>
          <p className="mt-4 text-xs text-muted">Failed generations are automatically refunded according to the job status. No unconfirmed prices or credit rates are displayed.</p>
          <Link href="/pricing" className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl border border-violet-400/30 px-4 text-xs font-semibold text-white transition hover:bg-violet-400/10">View pricing details <ArrowRight size={13}/></Link>
        </section>

        <section className="mt-12">
          <p className="eyebrow">Questions</p><h2 className="mt-2 font-display text-2xl font-bold text-white">Before you create.</h2>
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {[["How does pricing work?","Generation uses credits. The exact estimate is shown before you submit a job; pack prices will appear once payment rates are confirmed."],["What happens if a job fails?","Credits reserved for a failed generation are returned automatically."],["Can I use my own images?","Yes. Image editing and image-to-video workflows accept reference uploads. Only upload material you have rights and permission to use."],["Who can use NEXORA?","NEXORA is restricted to adults aged 18 and over. A signed server-side confirmation is required before protected features are available."]].map(([q,a]) => <div key={q} className="rounded-xl border border-line bg-panel p-4"><h3 className="text-sm font-semibold text-white">{q}</h3><p className="mt-2 text-xs leading-relaxed text-muted">{a}</p></div>)}
          </div>
        </section>

        <section className="mt-10 grid gap-4 md:grid-cols-3">
          {[
            { href: "/characters", label: "Characters", detail: "Manage reusable character references.", icon: Sparkles },
            { href: "/cases", label: "Creation cases", detail: "Explore reusable creative briefs.", icon: Layers },
            { href: "/workflows", label: "Workflows", detail: "Organize repeatable creation steps.", icon: Boxes },
          ].map((item) => (
            <Link key={item.href} href={item.href} className="group flex items-center gap-4 rounded-2xl border border-line bg-panel p-5 transition hover:border-lime/30">
              <span className="grid h-11 w-11 place-items-center rounded-xl border border-white/10 bg-white/[.035] text-lime"><item.icon size={18}/></span>
              <span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-white">{item.label}</span><span className="mt-1 block text-[10px] text-muted">{item.detail}</span></span>
              <ArrowUpRight size={15} className="text-dim transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-lime"/>
            </Link>
          ))}
        </section>

<section className="mt-10 rounded-[1.75rem] border border-violet-400/20 bg-[#121217] px-6 py-9 text-center sm:px-10">
          <p className="eyebrow justify-center">NEXORA creative studio</p>
          <h2 className="mt-3 font-display text-2xl font-bold text-white sm:text-3xl">Ready to create?</h2>
          <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-muted">Start with an idea, choose your workflow, and bring the first frame to life.</p>
          <Link href="/studio" className="btn-primary mt-6 min-h-11 px-6 text-xs"><Wand2 size={14}/> Start with NEXORA <ArrowRight size={14}/></Link>
        </section>

                <section className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-panel px-5 py-5 sm:px-7">
          <div>
            <p className="text-sm font-semibold text-white">Your creative history stays in one place.</p>
            <p className="mt-1 text-[11px] text-muted">Track active jobs, revisit finished images and videos, and download your work.</p>
          </div>
          <Link href="/tasks" className="btn-secondary h-10 px-4 text-xs">Open task history <ArrowRight size={13}/></Link>
        </section>
      </main>
    </>
  );
}
