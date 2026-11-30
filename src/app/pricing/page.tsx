import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Clapperboard, Image as ImageIcon, ShieldCheck, Sparkles, Wand2 } from "lucide-react";
import { Navbar } from "@/components/site/navbar";
import { Footer } from "@/components/site/footer";
import { imageCreditCost, videoCreditBase } from "@/lib/generations/pricing";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Pricing — NEXORA credits",
  description:
    "NEXORA's real credit rates: image generations and video generations priced per five seconds, with automatic refunds on failed jobs and no card processing on this deployment.",
};

const DURATIONS = [5, 10, 15, 20, 30];

export default function PricingPage() {
  const imageCost = imageCreditCost();
  const videoBase = videoCreditBase();
  const durationRows = DURATIONS.map((seconds) => ({
    seconds,
    credits: Math.max(1, Math.ceil(videoBase * (seconds / 5))),
  }));

  return (
    <>
      <Navbar />
      <main className="mx-auto w-full max-w-6xl px-4 py-12 pb-24 sm:px-6 lg:px-8">
        <section className="rounded-[2rem] border border-line bg-panel p-7 sm:p-10">
          <p className="eyebrow"><Sparkles size={13} /> Credit-based studio</p>
          <h1 className="mt-4 max-w-3xl font-display text-3xl font-bold tracking-tight text-white sm:text-5xl">
            Know exactly what a generation costs <span className="gradient-text">before you run it.</span>
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-muted">
            NEXORA bills in credits against real model inference. The rate below is the rate the studio
            charges — the same number is shown on the Generate button before you commit, and failed runs
            are refunded automatically.
          </p>
          <div className="mt-7 grid gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-line bg-black/20 p-5">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-lime/12 text-lime"><ImageIcon size={18} /></span>
              <p className="mt-4 text-2xl font-bold text-white">{imageCost} <span className="text-sm font-semibold text-muted">credit{imageCost === 1 ? "" : "s"}</span></p>
              <p className="mt-1 text-xs text-muted">Per image generation, any resolution.</p>
            </div>
            <div className="rounded-2xl border border-line bg-black/20 p-5">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-cyan/12 text-cyan"><Clapperboard size={18} /></span>
              <p className="mt-4 text-2xl font-bold text-white">{videoBase} <span className="text-sm font-semibold text-muted">credits</span></p>
              <p className="mt-1 text-xs text-muted">Per 5 seconds of video, including native audio when enabled.</p>
            </div>
            <div className="rounded-2xl border border-line bg-black/20 p-5">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-mint/12 text-mint"><ShieldCheck size={18} /></span>
              <p className="mt-4 text-2xl font-bold text-white">0 <span className="text-sm font-semibold text-muted">credits</span></p>
              <p className="mt-1 text-xs text-muted">For failed, rejected or unusable generations — refunded to your balance.</p>
            </div>
          </div>
        </section>

        <section className="mt-6 grid gap-4 lg:grid-cols-[1.15fr_1fr]">
          <div className="overflow-hidden rounded-2xl border border-line bg-panel">
            <div className="border-b border-line px-6 py-5">
              <h2 className="text-lg font-semibold text-white">Video cost by length</h2>
              <p className="mt-1 text-xs text-muted">
                Video is priced at {videoBase} credits per five seconds and scales with clip length.
                The maximum duration of the selected model is enforced in the studio.
              </p>
            </div>
            <div className="divide-y divide-line/70">
              {durationRows.map((row) => (
                <div key={row.seconds} className="flex items-center justify-between px-6 py-4">
                  <p className="text-sm text-white/85">{row.seconds} second clip</p>
                  <p className="font-display text-base font-bold text-cyan">{row.credits} credits</p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-line bg-panel p-6">
            <h2 className="text-lg font-semibold text-white">What every credit covers</h2>
            <ul className="mt-4 space-y-3 text-xs leading-relaxed text-muted">
              {[
                "The full model run — image or video, at the resolution you select.",
                "Private storage of the finished asset in your own account.",
                "Live job status: queued, processing, succeeded or failed, with the reason recorded.",
                "Reference-image handling for editing and image-to-video workflows.",
                "An auditable credit ledger entry for every reservation, charge and refund.",
              ].map((item) => (
                <li key={item} className="flex gap-2.5">
                  <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-mint" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="mt-6 rounded-2xl border border-line bg-panel p-6 sm:p-7">
          <h2 className="text-lg font-semibold text-white">How credits are added</h2>
          <p className="mt-2 max-w-3xl text-xs leading-relaxed text-muted">
            This deployment does not run a payment processor and never takes card details. Credits are
            granted by the platform operator — onboarding grants, promotions, and support adjustments.
            Nothing is charged automatically, and a displayed balance is not cash or transferable value.
            If paid packs are enabled later, the checkout will show currency, quantity and refund terms
            before payment is accepted.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href="/studio" className="btn-primary min-h-11 px-5 text-xs"><Wand2 size={14} /> See the cost in the studio</Link>
            <Link href="/credits" className="btn-secondary inline-flex min-h-11 items-center gap-2 rounded-xl border border-line px-5 text-xs font-semibold text-white">
              Credit ledger details <ArrowRight size={13} />
            </Link>
            <Link href="/refund-policy" className="btn-secondary inline-flex min-h-11 items-center gap-2 rounded-xl border border-line px-5 text-xs font-semibold text-white">
              Refund policy <ArrowRight size={13} />
            </Link>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
