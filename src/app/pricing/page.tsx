import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CheckCircle2, ShieldCheck, Sparkles } from "lucide-react";
import { Navbar } from "@/components/site/navbar";
import { Footer } from "@/components/site/footer";

export const metadata: Metadata = {
  title: "Pricing — NEXORA",
  description: "Understand how NEXORA credits work. Verified pack prices will be published when payment processing and generation rates are confirmed.",
};

export default function PricingPage() {
  return (
    <>
      <Navbar />
      <main className="mx-auto w-full max-w-6xl px-4 py-12 pb-24 sm:px-6 lg:px-8">
        <section className="rounded-[2rem] border border-line bg-panel p-7 sm:p-10">
          <p className="eyebrow"><Sparkles size={13}/> Credit-based studio</p>
          <h1 className="mt-4 max-w-3xl font-display text-3xl font-bold tracking-tight text-white sm:text-5xl">Know what a generation costs before you create.</h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-muted">NEXORA uses credits for image and video generation. Final pack prices and per-model rates are being verified against the live payment processor before publication.</p>
          <span className="mt-6 inline-flex rounded-full border border-amber-400/25 bg-amber-400/10 px-3 py-1.5 text-xs font-semibold text-amber-300">Pricing coming soon</span>
        </section>
        <section className="mt-6 grid gap-4 md:grid-cols-3">
          {[
            ["Starter pack","A first look at the studio","A small credit pack will be listed here once confirmed."],
            ["Creator pack","For regular creative work","A balanced pack will be listed here once confirmed."],
            ["Studio pack","For larger projects","A higher-volume pack will be listed here once confirmed."],
          ].map(([name,desc,detail]) => <article key={name} className="rounded-2xl border border-line bg-panel p-5"><h2 className="text-lg font-semibold text-white">{name}</h2><p className="mt-1 text-xs text-violet-300">{desc}</p><p className="mt-5 text-sm leading-relaxed text-muted">{detail}</p><p className="mt-5 border-t border-line pt-4 text-xs font-semibold text-muted">Price and credit quantity not yet published</p></article>)}
        </section>
        <section className="mt-6 rounded-2xl border border-line bg-panel p-6">
          <h2 className="text-lg font-semibold text-white">How credits work</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="flex gap-3"><CheckCircle2 size={18} className="mt-0.5 shrink-0 text-violet-400"/><div><h3 className="text-sm font-semibold text-white">See the estimate first</h3><p className="mt-1 text-xs leading-relaxed text-muted">The generation workflow shows the credit estimate before you submit.</p></div></div>
            <div className="flex gap-3"><ShieldCheck size={18} className="mt-0.5 shrink-0 text-violet-400"/><div><h3 className="text-sm font-semibold text-white">Failed jobs are refunded</h3><p className="mt-1 text-xs leading-relaxed text-muted">Credits reserved for a generation that fails are returned automatically.</p></div></div>
          </div>
          <p className="mt-5 text-xs leading-relaxed text-muted">NEXORA will publish image and video credit rates, currency, payment methods, and pack prices only after the processor configuration and actual model rates are confirmed. No placeholder prices are charged.</p>
          <Link href="/studio" className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-xl bg-violet-600 px-4 text-xs font-semibold text-white transition hover:bg-violet-500">Explore the studio <ArrowRight size={14}/></Link>
        </section>
      </main>
      <Footer />
    </>
  );
}
