"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ComponentType } from "react";
import { Logo } from "@/components/ui/logo";
import {
  ArrowUpRight, ChevronDown, Clapperboard, CreditCard, Image as ImageIcon,
  Layers, ListChecks, LogOut, Menu, MessageSquareText, Play, Sparkles,
  UserRound, X, UserCircle2, Images,
} from "lucide-react";
import { createClient } from "@/lib/supabase/browser";
import { AuthModal, openAuthModal } from "@/components/site/auth-modal";

const CREATE_ITEMS = [
  { href: "/tools/text-to-image", title: "Text-to-Image", description: "Turn a prompt into an image", icon: ImageIcon },
  { href: "/tools/image-editor", title: "Image Editor", description: "Edit, upscale, and restyle images", icon: Sparkles },
  { href: "/tools/text-to-video", title: "Text-to-Video", description: "Create video from a prompt", icon: Clapperboard },
  { href: "/tools/image-to-video", title: "Image-to-Video", description: "Animate a photo or image", icon: Play },
];
const TEMPLATE_ITEMS = ["Cinematic", "Portrait", "Fashion", "Product", "Landscape", "Anime", "Editorial", "Glamour", "Romance", "Fitness", "Fantasy"];
const PRIMARY_LINKS = [
  { href: "/templates", label: "Templates" },
  { href: "/pricing", label: "Pricing" },
  { href: "/jobs", label: "My Jobs" },
];

export function Navbar() {
  const pathname = usePathname();
  const [account, setAccount] = useState<{ name: string; email: string } | null>(null);
  const [openMenu, setOpenMenu] = useState<"create" | "templates" | "account" | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const menuRef = useRef<HTMLElement>(null);

  useEffect(() => {
    let cancelled = false;
    let supabase: ReturnType<typeof createClient> | null = null;
    try { supabase = createClient(); } catch { return; }
    const toAccount = (user: { email?: string; user_metadata?: Record<string, unknown> } | null) =>
      user ? { name: String(user.user_metadata?.name || user.email?.split("@")[0] || "Creator"), email: user.email ?? "" } : null;
    void supabase.auth.getUser().then(({ data }) => { if (!cancelled) setAccount(toAccount(data.user)); });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!cancelled) setAccount(toAccount(session?.user ?? null));
    });
    return () => { cancelled = true; sub.subscription.unsubscribe(); };
  }, []);

  useEffect(() => { setOpenMenu(null); setMobileOpen(false); }, [pathname]);
  useEffect(() => {
    if (!openMenu) return;
    const close = (event: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) setOpenMenu(null);
    };
    const key = (event: KeyboardEvent) => { if (event.key === "Escape") setOpenMenu(null); };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("pointerdown", close); document.removeEventListener("keydown", key); };
  }, [openMenu]);

  async function signOut() {
    try { const supabase = createClient(); await supabase.auth.signOut(); } catch { /* reset local presentation */ }
    setAccount(null); setOpenMenu(null); window.location.href = "/";
  }
  const active = (href: string) => pathname === href || pathname.startsWith(href + "/");
  const menuButton = (key: "create" | "templates" | "account", label: string, icon?: ComponentType<{size?:number}>) => {
    const Icon = icon;
    return <button type="button" onClick={() => setOpenMenu(openMenu === key ? null : key)} aria-expanded={openMenu === key} aria-haspopup="true" className={`inline-flex min-h-10 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold transition ${openMenu === key || (key === "templates" && active("/templates")) ? "bg-white/[.08] text-white" : "text-zinc-300 hover:bg-white/[.05] hover:text-white"}`}>{Icon ? <Icon size={14}/> : null}{label}<ChevronDown size={12} className="text-zinc-500"/></button>;
  };

  return (
    <>
      <header ref={menuRef} className="sticky top-0 z-50 border-b border-white/[.08] bg-[#08080b]/90 shadow-[0_8px_30px_rgba(0,0,0,.22)] backdrop-blur-2xl">
        <div className="mx-auto flex min-h-[68px] max-w-[1440px] items-center gap-4 px-4 sm:px-6">
          <Link href="/" className="flex shrink-0 items-center gap-2" aria-label="NEXORA home"><Logo/><span className="hidden border-l border-white/10 pl-2 text-[9px] font-medium uppercase tracking-[.16em] text-zinc-500 sm:inline">AI Studio</span></Link>
          <nav className="hidden flex-1 items-center justify-center gap-1 lg:flex" aria-label="Primary navigation">
            <div className="relative">{menuButton("create","Create",Sparkles)}
              {openMenu === "create" && <div className="absolute left-0 top-[calc(100%+12px)] z-[80] grid w-[360px] grid-cols-2 gap-1 rounded-2xl border border-white/10 bg-[#15151d] p-2 shadow-2xl">
                {CREATE_ITEMS.map(item => <Link key={item.href} href={item.href} className="group flex gap-3 rounded-xl p-3 transition hover:bg-white/[.06]"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-violet-500/10 text-violet-300"><item.icon size={16}/></span><span><span className="block text-xs font-semibold text-white">{item.title}</span><span className="mt-1 block text-[10px] leading-relaxed text-zinc-400">{item.description}</span></span></Link>)}
              </div>}
            </div>
            <Link href="/tools" aria-current={active("/tools") ? "page" : undefined} className={`rounded-xl px-3 py-2.5 text-xs font-semibold transition ${active("/tools") ? "bg-white/[.08] text-white" : "text-zinc-300 hover:bg-white/[.05] hover:text-white"}`}>Tools</Link>
            <div className="relative">{menuButton("templates","Templates",Layers)}
              {openMenu === "templates" && <div className="absolute left-0 top-[calc(100%+12px)] z-[80] w-56 rounded-2xl border border-white/10 bg-[#15151d] p-2 shadow-2xl">
                <Link href="/templates" className="flex min-h-10 items-center justify-between rounded-xl px-3 text-xs font-semibold text-white hover:bg-white/[.06]">All templates <ArrowUpRight size={13}/></Link>
                <div className="my-1 border-t border-white/[.08]"/>
                {TEMPLATE_ITEMS.map(item => <Link key={item} href={`/templates?category=${encodeURIComponent(item)}`} className="block rounded-lg px-3 py-2 text-xs text-zinc-300 hover:bg-white/[.06] hover:text-white">{item}</Link>)}
              </div>}
            </div>
            {PRIMARY_LINKS.slice(1).map(item => <Link key={item.href} href={item.href} aria-current={active(item.href) ? "page" : undefined} className={`rounded-xl px-3 py-2.5 text-xs font-semibold transition ${active(item.href) ? "bg-white/[.08] text-white" : "text-zinc-300 hover:bg-white/[.05] hover:text-white"}`}>{item.label}</Link>)}
          </nav>
          <div className="ml-auto flex shrink-0 items-center gap-2">
            <Link href="/credits" className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-violet-400/25 bg-violet-500/10 px-3 text-[11px] font-bold tabular-nums text-violet-200 transition hover:bg-violet-500/15"><Sparkles size={13}/> Credits</Link>
            {account ? <div className="relative">
              <button type="button" onClick={() => setOpenMenu(openMenu === "account" ? null : "account")} aria-haspopup="menu" aria-expanded={openMenu === "account"} className="flex h-10 items-center gap-2 rounded-xl border border-white/10 bg-white/[.04] px-2.5 text-xs font-semibold text-white hover:bg-white/[.08]"><span className="grid h-6 w-6 place-items-center rounded-full bg-violet-500 text-[10px] font-bold text-white">{account.name.slice(0,1).toUpperCase()}</span><span className="hidden max-w-[100px] truncate sm:inline">{account.name}</span><ChevronDown size={12}/></button>
              {openMenu === "account" && <div className="absolute right-0 top-[calc(100%+12px)] z-[90] w-60 rounded-2xl border border-white/10 bg-[#15151d] p-2 shadow-2xl" role="menu">
                <div className="px-3 py-2"><p className="truncate text-xs font-bold text-white">{account.name}</p><p className="truncate text-[10px] text-zinc-400">{account.email}</p></div><div className="my-1 border-t border-white/[.08]"/>
                {[{href:"/profile",label:"My profile",icon:UserCircle2},{href:"/credits",label:"Credits and billing",icon:CreditCard},{href:"/jobs",label:"Generation history",icon:ListChecks},{href:"/studio/library",label:"Saved creations",icon:Images},{href:"/help",label:"Help center",icon:MessageSquareText}].map(item => <Link key={item.href} href={item.href} role="menuitem" className="flex min-h-10 items-center gap-3 rounded-xl px-3 text-xs text-zinc-200 hover:bg-white/[.06]"><item.icon size={14} className="text-violet-300"/>{item.label}</Link>)}
                <div className="my-1 border-t border-white/[.08]"/><button type="button" role="menuitem" onClick={signOut} className="flex min-h-10 w-full items-center gap-3 rounded-xl px-3 text-left text-xs text-rose-300 hover:bg-rose-500/10"><LogOut size={14}/>Sign out</button>
              </div>}
            </div> : <button type="button" onClick={openAuthModal} className="hidden h-10 items-center rounded-xl border border-white/10 px-3 text-xs font-semibold text-white hover:bg-white/[.06] sm:inline-flex"><UserRound size={14} className="mr-1.5"/>Sign in</button>}
            <button type="button" onClick={() => setMobileOpen(v => !v)} aria-label={mobileOpen ? "Close navigation" : "Open navigation"} aria-expanded={mobileOpen} className="grid h-10 w-10 place-items-center rounded-xl border border-white/10 bg-white/[.04] text-white lg:hidden">{mobileOpen ? <X size={17}/> : <Menu size={17}/>}</button>
          </div>
          <AuthModal/>
        </div>
        {mobileOpen && <div className="border-t border-white/[.08] bg-[#101016] px-4 py-4 shadow-2xl lg:hidden">
          <nav className="mx-auto grid max-w-3xl grid-cols-2 gap-2" aria-label="Mobile navigation">
            {CREATE_ITEMS.map(item => <Link key={item.href} href={item.href} className="flex min-h-12 items-center gap-2 rounded-xl border border-white/[.08] bg-white/[.025] px-3 text-xs font-semibold text-white"><item.icon size={15} className="text-violet-300"/>{item.title}</Link>)}
            {[{href:"/tools",label:"All tools"},{href:"/templates",label:"All templates"},{href:"/workflows",label:"Workflows"},{href:"/pricing",label:"Pricing"},{href:"/jobs",label:"My jobs"},{href:"/characters",label:"Characters"},{href:"/credits",label:"Credits"},{href:"/help",label:"Help center"},{href:"/profile",label:"Account"}].map(item => <Link key={item.href} href={item.href} className="flex min-h-11 items-center rounded-xl border border-white/[.08] px-3 text-xs text-zinc-300">{item.label}</Link>)}
          </nav>
          {!account && <button type="button" onClick={() => {setMobileOpen(false);openAuthModal();}} className="mt-3 flex min-h-11 w-full items-center justify-center rounded-xl bg-violet-600 text-xs font-semibold text-white">Sign in / Create account</button>}
        </div>}
      </header>
      <nav aria-label="Mobile quick navigation" className="fixed inset-x-0 bottom-0 z-[60] grid grid-cols-4 border-t border-white/10 bg-[#0d0d13]/95 px-2 pb-[max(env(safe-area-inset-bottom),8px)] pt-2 backdrop-blur-2xl lg:hidden">
        {[{href:"/studio",label:"Create",icon:Sparkles},{href:"/templates",label:"Templates",icon:Layers},{href:"/jobs",label:"Jobs",icon:ListChecks},{href:account ? "/profile" : "/sign-in",label:"Account",icon:UserRound}].map(item => <Link key={item.href} href={item.href} className={`flex min-h-11 flex-col items-center justify-center gap-1 text-[9px] font-semibold ${active(item.href) ? "text-violet-300" : "text-zinc-400"}`}><item.icon size={16}/>{item.label}</Link>)}
      </nav>
    </>
  );
}
