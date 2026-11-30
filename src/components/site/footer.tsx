import Link from "next/link";
import { Logo } from "@/components/ui/logo";
import { ArrowUpRight, Image as ImageIcon, Video, ShieldCheck } from "lucide-react";

const groups = [
  { title: "Create", links: [{href:"/studio",label:"Creative studio"},{href:"/tools",label:"Explore tools"},{href:"/templates",label:"Templates"},{href:"/workflows",label:"Workflows"}] },
  { title: "Your workspace", links: [{href:"/studio/library",label:"Creative library"},{href:"/jobs",label:"Generation history"},{href:"/pricing",label:"Pricing & credits"},{href:"/account",label:"Account"}] },
  { title: "Platform", links: [{href:"/api-access",label:"Developer API"},{href:"/chat",label:"Creative assistant"},{href:"/characters",label:"Characters"},{href:"/cases",label:"Projects"}] },
  { title: "Company & policy", links: [{href:"/help",label:"Help center"},{href:"/legal/terms",label:"Terms of service"},{href:"/legal/privacy",label:"Privacy policy"},{href:"/refund-policy",label:"Refund policy"},{href:"/acceptable-use",label:"Acceptable use & safety"}] },
];

export function Footer() {
  return (
    <footer className="mt-16 border-t border-line bg-[#0b0915]/90">
      <div className="mx-auto max-w-[1440px] px-5 py-12 sm:px-7 lg:py-14">
        <div className="grid gap-10 lg:grid-cols-[1.35fr_2fr]">
          <div className="max-w-sm">
            <Link href="/" className="inline-flex items-center" aria-label="NEXORA home"><Logo/></Link>
            <p className="mt-4 text-xs leading-6 text-muted">A focused creative workspace for image generation, visual editing and cinematic video. Build, refine and organize your work in one place.</p>
            <div className="mt-5 flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-lime/20 bg-lime/[.07] px-3 py-1.5 text-[10px] font-semibold text-lime"><ImageIcon size={12}/> Image tools</span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan/20 bg-cyan/[.07] px-3 py-1.5 text-[10px] font-semibold text-cyan"><Video size={12}/> Video tools</span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[.03] px-3 py-1.5 text-[10px] font-semibold text-muted"><ShieldCheck size={12}/> 18+ access</span>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-4">
            {groups.map(group => <div key={group.title}><h3 className="mb-3 text-[10px] font-bold uppercase tracking-[.17em] text-white/75">{group.title}</h3><ul className="space-y-3">{group.links.map(link => <li key={link.href}><Link href={link.href} className="text-[11px] text-dim transition-colors hover:text-white">{link.label}</Link></li>)}</ul></div>)}
          </div>
        </div>
        <div className="mt-10 flex flex-col gap-3 border-t border-line pt-5 text-[10px] text-dim sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} NEXORA. All rights reserved.</p>
          <p className="flex items-center gap-1.5"><ShieldCheck size={12}/> 18+ platform. Use responsibly and respect consent.</p>
          <Link href="/legal/privacy" className="inline-flex items-center gap-1 hover:text-white">Privacy & safety <ArrowUpRight size={11}/></Link>
        </div>
      </div>
    </footer>
  );
}
