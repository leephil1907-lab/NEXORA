"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Check, ShieldAlert } from "lucide-react";

const PUBLIC_INFORMATION_PATHS = new Set(["/legal/terms", "/legal/privacy", "/acceptable-use", "/refund-policy", "/help"]);

export function AgeGate() {
  const pathname = usePathname();
  const [ready, setReady] = useState(false);
  const [show, setShow] = useState(true);
  const [over18, setOver18] = useState(false);
  const [respect, setRespect] = useState(false);
  const [under18, setUnder18] = useState(false);
  const [busy, setBusy] = useState(false);
  const [saveError, setSaveError] = useState("");

  useEffect(() => {
    if (PUBLIC_INFORMATION_PATHS.has(pathname)) {
      setShow(false);
      setReady(true);
      return;
    }
    let active = true;
    setReady(false);
    fetch("/api/age-verification", { cache: "no-store", credentials: "same-origin" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Secure age confirmation is unavailable.");
        const data = await response.json() as { verified?: boolean };
        if (active) setShow(data.verified !== true);
      })
      .catch(() => { if (active) setShow(true); })
      .finally(() => { if (active) setReady(true); });
    return () => { active = false; };
  }, [pathname]);

  useEffect(() => {
    if (!show) return;
    const previousOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    const stopEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    };
    window.addEventListener("keydown", stopEscape, true);
    return () => {
      document.documentElement.style.overflow = previousOverflow;
      window.removeEventListener("keydown", stopEscape, true);
    };
  }, [show]);

  if (!ready || !show) return null;
  const canEnter = over18 && respect && !under18 && !busy;

  async function confirm() {
    if (!canEnter) return;
    setBusy(true);
    setSaveError("");
    try {
      const response = await fetch("/api/age-verification", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirm: true, over18: true, respect: true }),
      });
      const data = await response.json().catch(() => ({})) as { error?: string; verified?: boolean };
      if (!response.ok || data.verified !== true) throw new Error(data.error || "Your age confirmation could not be saved.");
      const next = new URLSearchParams(window.location.search).get("next");
      if (next && next.startsWith("/") && !next.startsWith("//")) {
        window.location.replace(next);
        return;
      }
      setShow(false);
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : "Your age confirmation could not be saved. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div role="dialog" aria-modal="true" aria-label="NEXORA 18+ confirmation" className="fixed inset-0 z-[200] flex items-center justify-center overflow-y-auto bg-ink/[0.96] p-4 py-8 backdrop-blur-md">
      <div className="liquid-surface my-auto w-full max-w-md rounded-[1.75rem] border border-lime/25 bg-[#0d1424] p-6 shadow-2xl sm:p-8" style={{ animation: "nexora-age-in .35s cubic-bezier(.22,1,.36,1)" }}>
        <div className="flex items-center gap-3">
          <div className="grid h-12 w-12 place-items-center rounded-2xl border border-lime/30 bg-lime/15 text-lime"><ShieldAlert size={22} /></div>
          <div>
            <h2 className="font-display text-xl font-extrabold tracking-tight text-white">You must be 18 or older to use NEXORA.</h2>
            <p className="mt-1 text-xs text-muted">This service includes adult-oriented generation features.</p>
          </div>
        </div>
        <div className="mt-6 space-y-3">
          <button type="button" aria-pressed={over18 && !under18} onClick={() => { setOver18(true); setUnder18(false); }} className={`flex w-full items-start gap-3 rounded-2xl border p-4 text-left transition-colors ${over18 && !under18 ? "border-lime/40 bg-lime/10" : "border-line bg-white/[0.02] hover:border-white/15"}`}>
            <span className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md border ${over18 && !under18 ? "border-lime bg-lime text-ink" : "border-white/15 text-transparent"}`}><Check size={13} strokeWidth={3} /></span>
            <span className="text-sm font-medium text-white">I am 18 years or older.</span>
          </button>
          <button type="button" aria-pressed={under18} onClick={() => { setUnder18(true); setOver18(false); setRespect(false); }} className={`flex w-full items-start gap-3 rounded-2xl border p-4 text-left transition-colors ${under18 ? "border-rose/40 bg-rose/10" : "border-line bg-white/[0.02] hover:border-white/15"}`}>
            <span className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md border ${under18 ? "border-rose bg-rose text-white" : "border-white/15 text-transparent"}`}>{under18 ? "×" : ""}</span>
            <span className="text-sm font-medium text-white">I am under 18.</span>
          </button>
          <button type="button" aria-pressed={respect} onClick={() => setRespect(value => !value)} disabled={under18} className={`flex w-full items-start gap-3 rounded-2xl border p-4 text-left transition-colors disabled:opacity-40 ${respect ? "border-lime/40 bg-lime/10" : "border-line bg-white/[0.02] hover:border-white/15"}`}>
            <span className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md border ${respect ? "border-lime bg-lime text-ink" : "border-white/15 text-transparent"}`}><Check size={13} strokeWidth={3} /></span>
            <span className="text-sm font-medium text-white">I agree to follow the content rules and respect consent.</span>
          </button>
        </div>
        {under18 && <p role="alert" className="mt-3 rounded-xl border border-rose/25 bg-rose/10 p-3 text-xs text-rose-200">Access is restricted to adults. You cannot continue to NEXORA.</p>}
        {saveError && <p role="alert" className="mt-3 text-xs text-rose-300">{saveError}</p>}
        <button type="button" disabled={!canEnter} onClick={confirm} className={`btn-primary mt-5 w-full !py-3 text-sm ${!canEnter ? "cursor-not-allowed opacity-40" : ""}`}>{busy ? "Saving secure confirmation…" : "Continue to NEXORA"}</button>
        <button type="button" onClick={() => window.location.replace("https://www.google.com/")} className="mt-3 w-full rounded-xl border border-line px-4 py-3 text-xs font-semibold text-muted hover:text-white">Leave site</button>
        <p className="mt-4 text-center text-[10px] leading-relaxed text-dim">Your confirmation is stored in a signed, HTTP-only cookie and expires after one year. This is a self-declaration, not identity-document age verification.{" "}
          <Link href="/legal/terms" className="text-lime hover:underline">Terms</Link> · <Link href="/legal/privacy" className="text-lime hover:underline">Privacy</Link> · <Link href="/acceptable-use" className="text-lime hover:underline">Acceptable Use</Link>
        </p>
      </div>
      <style jsx global>{`@keyframes nexora-age-in { from { opacity: 0; transform: translateY(14px) scale(0.98); } to { opacity: 1; transform: translateY(0) scale(1); } }`}</style>
    </div>
  );
}
