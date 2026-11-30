"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RefreshCcw, Home } from "lucide-react";

export default function ErrorBoundary({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("NEXORA route error:", error);
  }, [error]);

  return (
    <main className="mx-auto flex min-h-[70vh] w-full max-w-3xl flex-col items-center justify-center px-5 py-20 text-center">
      <span className="grid h-14 w-14 place-items-center rounded-2xl border border-rose/30 bg-rose/10 text-rose-300">
        <AlertTriangle size={24} />
      </span>
      <h1 className="mt-6 font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
        Something interrupted this view.
      </h1>
      <p className="mt-3 max-w-md text-sm leading-7 text-muted">
        The page hit an unexpected error. Your account, credits and saved generations are unaffected — retry, or head back to a working area.
      </p>
      {error.digest && (
        <p className="mt-3 rounded-lg border border-line bg-black/25 px-3 py-1.5 font-mono text-[10px] text-dim">
          Reference: {error.digest}
        </p>
      )}
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <button type="button" onClick={reset} className="btn-primary min-h-11 px-5 text-xs">
          <RefreshCcw size={14} /> Try again
        </button>
        <Link href="/" className="btn-secondary inline-flex min-h-11 items-center gap-2 rounded-xl border border-line px-5 text-xs font-semibold text-white">
          <Home size={14} /> Return home
        </Link>
      </div>
    </main>
  );
}
