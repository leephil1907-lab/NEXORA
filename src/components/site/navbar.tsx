"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Logo } from "@/components/ui/logo";
import { LayoutGrid, Layers, ListChecks, MessageSquareText, Sparkles, UserRound, Bot, Workflow, KeyRound, ChevronDown, CreditCard, Images, LogOut, UserCircle2 } from "lucide-react";
import { createClient } from "@/lib/supabase/browser";
import { AuthModal, openAuthModal } from "@/components/site/auth-modal";

const LINKS = [
  { href: "/tools", label: "Explore", icon: LayoutGrid },
  { href: "/templates", label: "Templates", icon: Layers },
  { href: "/cases", label: "Cases", icon: Workflow },
  { href: "/workflows", label: "Flows", icon: Workflow },
  { href: "/characters", label: "Characters", icon: Bot },
  { href: "/api-access", label: "API", icon: KeyRound },
  { href: "/tasks", label: "Tasks", icon: ListChecks },
  { href: "/chat", label: "Chat", icon: MessageSquareText },
  { href: "/profile", label: "Profile", icon: UserRound },
];

/** Tool-first header — the reference sites' navigation flow. */
export function Navbar() {
  const pathname = usePathname();
  const [account, setAccount] = useState<{ name: string; email: string } | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    const supabase = (() => {
      try {
        return createClient();
      } catch {
        return null;
      }
    })();
    if (!supabase) return;
    const toAccount = (user: { email?: string; user_metadata?: Record<string, unknown> } | null) =>
      user
        ? {
            name: String(user.user_metadata?.name || user.email?.split("@")[0] || "Creator"),
            email: user.email ?? "",
          }
        : null;
    void supabase.auth.getUser().then(({ data }) => {
      if (!cancelled) setAccount(toAccount(data.user));
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!cancelled) setAccount(toAccount(session?.user ?? null));
    });
    return () => {
      cancelled = true;
      sub.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => setMenuOpen(false), [pathname]);

  async function signOut() {
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
    } catch {
      /* still clear local state */
    }
    setAccount(null);
    setMenuOpen(false);
    window.location.href = "/";
  }
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-ink">
      <div className="mx-auto flex max-w-[1400px] items-center gap-3 px-5 py-3.5">
        <Link href="/" className="flex shrink-0 items-center gap-2 rounded-xl" aria-label="NEXORA home">
          <Logo />
        </Link>
        <span className="rounded-full border border-rose/30 bg-rose/10 px-2 py-0.5 text-[8px] font-bold uppercase tracking-[0.14em] text-rose">
          18+
        </span>
        <nav className="flex flex-1 items-center gap-1 overflow-x-auto scrollbar-none" aria-label="Main">
          {LINKS.map((link) => {
            const active = pathname === link.href || (link.href !== "/" && pathname.startsWith(link.href));
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-semibold transition-colors duration-200 ${
                  active ? "bg-white/[0.07] text-white" : "text-muted hover:bg-white/[0.04] hover:text-white"
                }`}
              >
                <link.icon size={13} className={active ? "text-lime" : "text-dim"} />
                {link.label}
              </Link>
            );
          })}
        </nav>
        <Link
          href="/credits"
          className="btn-primary hidden shrink-0 items-center gap-1.5 !px-4 !py-2 text-xs sm:inline-flex"
        >
          <Sparkles size={12} /> Credits
        </Link>
        <Link href="/studio" className="btn-secondary hidden shrink-0 !px-4 !py-2 text-xs lg:inline-flex">
          Studio
        </Link>

        {account ? (
          <div className="relative shrink-0" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              className="flex items-center gap-2 rounded-xl border border-line bg-white/[0.03] px-2.5 py-1.5 text-xs font-semibold text-white/85 transition-colors hover:border-white/15"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
            >
              <span className="grid h-6 w-6 place-items-center rounded-full bg-gradient-to-br from-lime/80 to-cyan/70 text-[10px] font-bold text-ink">
                {account.name.slice(0, 1).toUpperCase()}
              </span>
              <span className="hidden max-w-[90px] truncate sm:inline">{account.name}</span>
              <ChevronDown size={12} className={`text-dim transition-transform ${menuOpen ? "rotate-180" : ""}`} />
            </button>
            {menuOpen && (
              <>
                <button type="button" aria-label="Close menu" className="fixed inset-0 z-40 cursor-default" onClick={() => setMenuOpen(false)} />
                <div className="glass-strong absolute right-0 top-[calc(100%+8px)] z-50 w-56 rounded-2xl border border-white/10 p-1.5" role="menu">
                  <div className="px-3 py-2.5">
                    <p className="truncate text-xs font-semibold text-white">{account.name}</p>
                    <p className="truncate text-[10px] text-dim">{account.email}</p>
                  </div>
                  <div className="mx-2 mb-1.5 border-t border-line" />
                  {[
                    { href: "/profile", label: "Profile", icon: UserCircle2 },
                    { href: "/credits", label: "Purchases & credits", icon: CreditCard },
                    { href: "/studio", label: "My creations", icon: Images },
                  ].map((row) => (
                    <Link
                      key={row.href}
                      href={row.href}
                      role="menuitem"
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-medium text-white/80 transition-colors hover:bg-white/[0.06] hover:text-white"
                    >
                      <row.icon size={14} className="text-lime" />
                      {row.label}
                    </Link>
                  ))}
                  <div className="mx-2 my-1.5 border-t border-line" />
                  <button
                    type="button"
                    role="menuitem"
                    onClick={signOut}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-medium text-rose/90 transition-colors hover:bg-rose/10"
                  >
                    <LogOut size={14} />
                    Sign out
                  </button>
                </div>
              </>
            )}
          </div>
        ) : (
          <button
            type="button"
            onClick={openAuthModal}
            className="btn-secondary hidden shrink-0 items-center gap-1.5 !px-4 !py-2 text-xs sm:inline-flex"
          >
            <UserRound size={12} /> Sign in
          </button>
        )}
        <AuthModal />
      </div>
    </header>
  );
}
