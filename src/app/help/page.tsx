import type { Metadata } from "next";
import Link from "next/link";
import { Navbar } from "@/components/site/navbar";
import { Footer } from "@/components/site/footer";
import { BookOpen, CreditCard, History, ShieldCheck, Wrench } from "lucide-react";

export const metadata: Metadata = {
  title: "Help center",
  description: "Help with NEXORA accounts, credits, generations and content rules.",
};

const topics = [
  { title: "Generation status", detail: "Find active, completed and failed jobs, and review the provider status attached to each run.", href: "/tasks", icon: History },
  { title: "Credits and billing", detail: "Understand credit reservations, generation costs and automatic refunds for failed jobs.", href: "/credits", icon: CreditCard },
  { title: "Using the studio", detail: "Open the creation workspace and browse the available image and video workflows.", href: "/studio", icon: Wrench },
  { title: "Safety and consent", detail: "Read the rules for uploads, likeness, consent, prohibited content and reporting.", href: "/acceptable-use", icon: ShieldCheck },
  { title: "Terms and privacy", detail: "Review the service terms and how account, prompt and media data is handled.", href: "/legal/terms", icon: BookOpen },
];

export default function HelpPage() {
  return <><Navbar /><main className="mx-auto max-w-5xl px-5 pb-20 pt-12">
    <p className="text-[10px] font-bold uppercase tracking-[.2em] text-lime">NEXORA support</p>
    <h1 className="mt-3 font-display text-4xl font-extrabold text-white">How can we help?</h1>
    <p className="mt-3 max-w-2xl text-sm leading-7 text-muted">Find guidance for the studio, your account, generation jobs and platform policies.</p>
    <div className="mt-8 grid gap-3 sm:grid-cols-2">{topics.map(item => <Link key={item.href} href={item.href} className="rounded-2xl border border-line bg-panel p-5 transition hover:border-lime/30">
      <item.icon size={19} className="text-lime" /><h2 className="mt-4 text-sm font-semibold text-white">{item.title}</h2><p className="mt-2 text-xs leading-6 text-muted">{item.detail}</p><span className="mt-4 inline-block text-[11px] font-semibold text-lime">Open guide →</span>
    </Link>)}</div>
    <p className="mt-8 rounded-2xl border border-line bg-panel p-5 text-xs leading-6 text-muted">For account-specific issues, keep the generation job ID and relevant error details. A direct support contact and operator information will be published here once those details are configured. Do not send passwords, API keys or private credentials.</p>
  </main><Footer /></>;
}
