"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowUpRight, Check, LoaderCircle, Mail, X } from "lucide-react";
import { createClient } from "@/lib/supabase/browser";

/** Opens the shared sign-in modal from anywhere: `openAuthModal()`. */
export function openAuthModal() {
  window.dispatchEvent(new CustomEvent("nexora:auth"));
}

/** Dude-style login modal — email code sign-in without leaving the page. */
export function AuthModal() {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const emailRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handler = () => {
      setSent(false);
      setError("");
      setOpen(true);
    };
    window.addEventListener("nexora:auth", handler);
    return () => window.removeEventListener("nexora:auth", handler);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    const t = window.setTimeout(() => emailRef.current?.focus(), 60);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.clearTimeout(t);
    };
  }, [open]);

  if (!open) return null;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const supabase = (() => {
      try {
        return createClient();
      } catch {
        return null;
      }
    })();
    if (!supabase) {
      setError("Sign-in is not configured on this deployment.");
      return;
    }
    setBusy(true);
    const { error: otpError } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: {
        emailRedirectTo: `${(process.env.NEXT_PUBLIC_APP_URL || window.location.origin).replace(/\/$/, "")}/auth/callback?next=${encodeURIComponent("/studio")}`,
      },
    });
    setBusy(false);
    if (otpError) setError(otpError.message);
    else setSent(true);
  }

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Sign in to NEXORA">
      <button type="button" aria-label="Close sign in" onClick={() => setOpen(false)} className="absolute inset-0 bg-ink/70 backdrop-blur-sm" />
      <div className="glass-strong liquid-surface relative w-full max-w-[400px] rounded-3xl border border-white/10 p-7">
        <button type="button" onClick={() => setOpen(false)} className="btn-ghost absolute right-3.5 top-3.5 !p-2" aria-label="Close">
          <X size={15} />
        </button>

        {sent ? (
          <div className="py-4 text-center">
            <span className="mx-auto grid h-11 w-11 place-items-center rounded-2xl bg-lime/12 text-lime">
              <Check size={20} />
            </span>
            <h2 className="mt-3 font-display text-lg font-semibold text-white">Check your inbox</h2>
            <p className="mt-1.5 text-xs leading-relaxed text-muted">
              We sent a one-time sign-in link to <span className="text-white">{email}</span>. Open it on this device to enter the studio.
            </p>
            <button type="button" onClick={() => setSent(false)} className="btn-secondary mt-4 !py-2 text-xs">
              Use a different email
            </button>
          </div>
        ) : (
          <>
            <span className="grid h-10 w-10 place-items-center rounded-2xl bg-lime/12 text-lime">
              <Mail size={18} />
            </span>
            <h2 className="mt-3 font-display text-lg font-semibold text-white">Sign in to NEXORA</h2>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              Real generative models, honest credit pricing. Enter your email and we&apos;ll send a one-time code — no password needed.
            </p>

            <form onSubmit={submit} className="mt-4 space-y-2.5">
              <input
                ref={emailRef}
                type="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                className="field w-full"
              />
              {error && (
                <p className="rounded-xl border border-rose/30 bg-rose/10 px-3.5 py-2 text-[11px] text-rose">{error}</p>
              )}
              <button type="submit" disabled={busy} className="btn-primary flex w-full items-center justify-center gap-2 !py-2.5 text-sm">
                {busy ? <LoaderCircle size={14} className="animate-spin" /> : <ArrowUpRight size={14} />}
                {busy ? "Sending code…" : "Continue with email"}
              </button>
            </form>

            <p className="mt-3.5 text-[10px] leading-relaxed text-dim">
              NEXORA is an adults-only (18+) studio. By continuing you agree to the{" "}
              <Link href="/legal/terms" className="text-lime hover:underline" onClick={() => setOpen(false)}>Terms</Link> and{" "}
              <Link href="/legal/privacy" className="text-lime hover:underline" onClick={() => setOpen(false)}>Privacy Policy</Link>.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
