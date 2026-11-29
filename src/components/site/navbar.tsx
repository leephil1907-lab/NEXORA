"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Logo } from "@/components/ui/logo";
import { LayoutGrid, Layers, ListChecks, MessageSquareText, Sparkles, UserRound, Bot, Workflow, KeyRound, ChevronDown, CreditCard, Images, LogOut, UserCircle2, Menu, X, Clapperboard } from "lucide-react";
import { createClient } from "@/lib/supabase/browser";
import { AuthModal, openAuthModal } from "@/components/site/auth-modal";

const LINKS = [
  { href: "/tools", label: "Explore", icon: LayoutGrid },
  { href: "/templates", label: "Templates", icon: Layers },
  { href: "/studio", label: "Studio", icon: Clapperboard },
  { href: "/workflows", label: "Workflows", icon: Workflow },
  { href: "/tasks", label: "Creations", icon: ListChecks },
  { href: "/chat", label: "Assistant", icon: MessageSquareText },
  { href: "/characters", label: "Characters", icon: Bot },
  { href: "/api-access", label: "API", icon: KeyRound },
];

export function Navbar() {
  const pathname = usePathname();
  const [account, setAccount] = useState<{ name: string; email: string } | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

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

  useEffect(() => { setMenuOpen(false); setMobileOpen(false); }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const close = (event: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) setMenuOpen(false);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [menuOpen]);

  async function signOut() {
    try { const supabase = createClient(); await supabase.auth.signOut(); } catch { /* local UI still resets */ }
    setAccount(null);
    setMenuOpen(false);
    window.location.href = "/";
  }

  const isActive = (href: string) => pathname === href || pathname.startsWith(href + "/");
  const navLink = (link: (typeof LINKS)[number], mobile = false) => {
    const active = isActive(link.href);
    return (
      <Link key={link.href} href={link.href} aria-current={active ? "page" : undefined}
        className={mobile
          ? "flex min-h-12 items-center gap-3 rounded-xl border border-white/[.06] px-3.5 text-sm font-semibold " + (active ? "border-lime/25 bg-lime/10 text-white" : "bg-white/[.02] text-muted hover:bg-white/[.06] hover:text-white")
          : "flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-2.5 text-[11px] font-semibold transition-colors " + (active ? "bg-white/[.08] text-white" : "text-muted hover:bg-white/[.05] hover:text-white")}>
        <link.icon size={14} className={active ? "text-lime" : "text-dim"} />{link.label}
      </Link>
    );
  };

  return (
    <header className="sticky top-0 z-50 border-b border-line bg-[#0d0b18]/95 shadow-[0_8px_30px_rgba(0,0,0,.14)] backdrop-blur-2xl">
      <div className="mx-auto flex min-h-[68px] max-w-[1440px] items-center gap-3 px-4 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center gap-2" aria-label="NEXORA home"><Logo /></Link>
        <span className="hidden rounded-full border border-rose/30 bg-rose/10 px-2 py-1 text-[9px] font-bold tracking-wider text-rose sm:inline-flex">18+</span>
        <nav className="hidden min-w-0 flex-1 items-center gap-1 overflow-x-auto scrollbar-none xl:flex" aria-label="Primary navigation">
          {LINKS.map((link) => navLink(link))}
        </nav>
        <div className="ml-auto flex shrink-0 items-center gap-2">
          <Link href="/credits" className="hidden h-9 items-center gap-1.5 rounded-xl border border-lime/25 bg-lime/10 px-3 text-[11px] font-bold text-lime transition hover:bg-lime/15 sm:inline-flex">
            <Sparkles size={13}/> Credits
          </Link>
          {account ? (
            <div className="relative" ref={menuRef}>
              <button type="button" onClick={() => setMenuOpen(v => !v)} aria-haspopup="menu" aria-expanded={menuOpen}
                className="flex h-9 items-center gap-2 rounded-xl border border-line bg-white/[.04] px-2.5 text-xs font-semibold text-white hover:border-white/20">
                <span className="grid h-6 w-6 place-items-center rounded-full bg-gradient-to-br from-lime to-cyan text-[10px] font-extrabold text-ink">{account.name.slice(0,1).toUpperCase()}</span>
                <span className="hidden max-w-[100px] truncate sm:inline">{account.name}</span><ChevronDown size={12} className="text-dim"/>
              </button>
              {menuOpen && <div className="glass-strong absolute right-0 top-[calc(100%+10px)] z-[70] w-60 rounded-2xl border border-white/10 p-2 shadow-2xl" role="menu">
                <div className="px-3 py-2"><p className="truncate text-xs font-bold text-white">{account.name}</p><p className="truncate text-[10px] text-dim">{account.email}</p></div>
                <div className="my-1 border-t border-line"/>
                {[{href:"/profile",label:"Account profile",icon:UserCircle2},{href:"/studio/library",label:"My library",icon:Images},{href:"/credits",label:"Credits & billing",icon:CreditCard}].map(item => <Link key={item.href} href={item.href} role="menuitem" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs text-white/80 hover:bg-white/[.06]"><item.icon size={14} className="text-lime"/>{item.label}</Link>)}
                <div className="my-1 border-t border-line"/>
                <button type="button" role="menuitem" onClick={signOut} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-xs text-rose hover:bg-rose/10"><LogOut size={14}/>Sign out</button>
              </div>}
            </div>
          ) : <button type="button" onClick={openAuthModal} className="hidden h-9 items-center gap-1.5 rounded-xl border border-line px-3 text-[11px] font-semibold text-white hover:bg-white/[.06] sm:inline-flex"><UserRound size={13}/> Sign in</button>}
          <button type="button" onClick={() => setMobileOpen(v => !v)} aria-label={mobileOpen ? "Close navigation" : "Open navigation"} aria-expanded={mobileOpen}
            className="grid h-9 w-9 place-items-center rounded-xl border border-line bg-white/[.04] text-white hover:bg-white/[.08] xl:hidden">{mobileOpen ? <X size={17}/> : <Menu size={17}/>}</button>
        </div>
        <AuthModal/>
      </div>
      {mobileOpen && <div className="border-t border-line bg-[#0d0b18] px-4 pb-5 pt-4 shadow-2xl xl:hidden">
        <div className="mx-auto max-w-[1440px]">
          <div className="mb-3 flex items-center justify-between"><p className="text-[10px] font-bold uppercase tracking-[.2em] text-dim">Navigate NEXORA</p><span className="rounded-full border border-rose/30 bg-rose/10 px-2 py-1 text-[9px] font-bold text-rose">18+ PLATFORM</span></div>
          <nav className="grid grid-cols-2 gap-2 sm:grid-cols-3" aria-label="Mobile navigation">{LINKS.map(link => navLink(link,true))}</nav>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Link href="/credits" className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-lime/25 bg-lime/10 text-xs font-bold text-lime"><Sparkles size={14}/> Credits & plans</Link>
            {account ? <Link href="/profile" className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-line bg-white/[.03] text-xs font-semibold text-white"><UserRound size={14}/> My account</Link> : <button type="button" onClick={() => { setMobileOpen(false); openAuthModal(); }} className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-line bg-white/[.03] text-xs font-semibold text-white"><UserRound size={14}/> Sign in / Join</button>}
          </div>
        </div>
      </div>}
    </header>
  );
}
