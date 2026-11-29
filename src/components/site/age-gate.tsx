"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, ShieldAlert } from "lucide-react";

const AGE_KEY = "nexora-age-gate-v2";
const AGE_COOKIE = "nexora_age_ok";

type AgeGateRecord = { over18: true; respect: true; time: string };

function readAgeGate(): AgeGateRecord | null {
  if (typeof window === "undefined") return null;
  try {
    // supersede the pre-v2 confirmation — everyone confirms once on the new gate
    window.localStorage.removeItem("nexora-age-gate");
    const raw = window.localStorage.getItem(AGE_KEY);
    return raw ? (JSON.parse(raw) as AgeGateRecord) : null;
  } catch {
    return null;
  }
}

/**
 * Site-wide 18+ gate. Renders above every page and blocks all access until the
 * visitor personally confirms both statements. Persisted per browser.
 */
export function AgeGate() {
  const [ready, setReady] = useState(false);
  const [show, setShow] = useState(false);
  const [over18, setOver18] = useState(false);
  const [respect, setRespect] = useState(false);

  useEffect(() => {
    const existing = readAgeGate();
    if (existing) {
      setReady(true);
      return;
    }
    setShow(true);
    setReady(true);
  }, []);

  // hard block: lock page scroll + mark background inert while the gate is up
  useEffect(() => {
    if (!show) return;
    const prevOverflow = document.documentElement.style.overflow;
    const prevPointer = document.body.style.pointerEvents;
    document.documentElement.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") event.stopPropagation();
    };
    window.addEventListener("keydown", onKey, true);
    return () => {
      document.documentElement.style.overflow = prevOverflow;
      document.body.style.pointerEvents = prevPointer;
      window.removeEventListener("keydown", onKey, true);
    };
  }, [show]);

  if (!ready || !show) return null;

  const canEnter = over18 && respect;

  function confirm() {
    if (!canEnter) return;
    const record: AgeGateRecord = { over18: true, respect: true, time: new Date().toISOString() };
    try {
      window.localStorage.setItem(AGE_KEY, JSON.stringify(record));
      document.cookie = `${AGE_COOKIE}=1; path=/; max-age=${60 * 60 * 24 * 180}; samesite=lax`;
    } catch {
      /* storage unavailable — gate will re-appear next visit */
    }
    setShow(false);
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="NEXORA 18+ confirmation"
      className="fixed inset-0 z-[200] flex items-center justify-center bg-ink/[0.92] p-5 backdrop-blur-md"
    >
      <div
        className="liquid-surface w-full max-w-md rounded-[1.75rem] border border-lime/25 bg-[#0d1424] p-8 shadow-2xl"
        style={{ animation: "nexora-age-in .35s cubic-bezier(.22,1,.36,1)" }}
      >
        <div className="flex items-center gap-3">
          <div className="grid h-12 w-12 place-items-center rounded-2xl border border-lime/30 bg-lime/15 text-lime">
            <ShieldAlert size={22} />
          </div>
          <div>
            <h2 className="font-display text-xl font-extrabold tracking-tight text-white">Confirm you&apos;re 18+</h2>
            <p className="text-xs text-muted">NEXORA hosts adult-creative tools and content.</p>
          </div>
        </div>

        <div className="mt-6 space-y-3">
          <button
            type="button"
            onClick={() => setOver18((value) => !value)}
            className={`flex w-full items-start gap-3 rounded-2xl border p-4 text-left transition-colors duration-200 ${
              over18 ? "border-lime/40 bg-lime/10" : "border-line bg-white/[0.02] hover:border-white/15"
            }`}
          >
            <span className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md border ${over18 ? "border-lime bg-lime text-ink" : "border-white/15 text-transparent"}`}>
              <Check size={13} strokeWidth={3} />
            </span>
            <span className="text-sm font-medium text-white">I confirm that I am 18 years or older.</span>
          </button>
          <button
            type="button"
            onClick={() => setRespect((value) => !value)}
            className={`flex w-full items-start gap-3 rounded-2xl border p-4 text-left transition-colors duration-200 ${
              respect ? "border-lime/40 bg-lime/10" : "border-line bg-white/[0.02] hover:border-white/15"
            }`}
          >
            <span className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md border ${respect ? "border-lime bg-lime text-ink" : "border-white/15 text-transparent"}`}>
              <Check size={13} strokeWidth={3} />
            </span>
            <span className="text-sm font-medium text-white">I agree to follow the rules and use the platform respectfully.</span>
          </button>
        </div>

        <button
          type="button"
          disabled={!canEnter}
          onClick={confirm}
          className={`btn-primary mt-6 w-full !py-3 text-sm ${!canEnter ? "cursor-not-allowed opacity-40" : ""}`}
        >
          Continue to NEXORA
        </button>

        <p className="mt-4 text-center text-[10px] leading-relaxed text-dim">
          By entering, you confirm you&apos;re 18+ and agree to use the platform respectfully.{" "}
          <Link href="/legal/terms" className="text-lime hover:underline">Terms</Link> ·{" "}
          <Link href="/legal/privacy" className="text-lime hover:underline">Privacy</Link>
        </p>
      </div>
      <style jsx global>{`
        @keyframes nexora-age-in {
          from { opacity: 0; transform: translateY(14px) scale(0.98); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
      `}</style>
    </div>
  );
}
