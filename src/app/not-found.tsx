import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Compass, Home, Search } from "lucide-react";
import { Navbar } from "@/components/site/navbar";
import { Footer } from "@/components/site/footer";

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false, follow: false },
};

const SUGGESTIONS = [
  { href: "/studio", label: "Creative studio", detail: "Open the full generation workspace." },
  { href: "/tools", label: "All creative tools", detail: "Browse every image and video workflow." },
  { href: "/templates", label: "Templates", detail: "Start from a ready-made prompt preset." },
  { href: "/help", label: "Help center", detail: "Guides for accounts, credits and jobs." },
];

export default function NotFound() {
  return (
    <>
      <Navbar />
      <main className="mx-auto w-full max-w-[1100px] px-5 py-16 pb-24 sm:px-6 lg:px-8">
        <section className="relative overflow-hidden rounded-[2rem] border border-line bg-panel p-7 sm:p-10">
          <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-lime/10 blur-3xl" />
          <div className="relative">
            <p className="inline-flex items-center gap-2 rounded-full border border-lime/25 bg-lime/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[.2em] text-lime">
              <Compass size={13} /> Error 404
            </p>
            <h1 className="mt-5 max-w-2xl font-display text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
              This page drifted out of frame.
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-7 text-muted">
              The link may be outdated, or the tool you followed no longer exists. Everything below is still live.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/" className="btn-primary min-h-11 px-5 text-xs">
                <Home size={14} /> Back to home
              </Link>
              <Link href="/tools" className="btn-secondary inline-flex min-h-11 items-center gap-2 rounded-xl border border-line px-5 text-xs font-semibold text-white">
                <Search size={14} /> Browse tools
              </Link>
            </div>
          </div>
        </section>

        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {SUGGESTIONS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="group flex items-center gap-4 rounded-2xl border border-line bg-panel p-5 transition hover:border-lime/30"
            >
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-white">{item.label}</span>
                <span className="mt-1 block text-[11px] leading-relaxed text-muted">{item.detail}</span>
              </span>
              <ArrowRight size={15} className="shrink-0 text-dim transition group-hover:translate-x-0.5 group-hover:text-lime" />
            </Link>
          ))}
        </div>
      </main>
      <Footer />
    </>
  );
}
