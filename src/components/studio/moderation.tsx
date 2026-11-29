"use client";

import { useCallback, useEffect, useState } from "react";
import { Ban, Check, Flag, Gavel, LoaderCircle, RefreshCw, ShieldOff, ShieldCheck, Wrench } from "lucide-react";
import { cn } from "@/lib/utils";
import { TOOLS } from "@/lib/tools/registry";

type ReportRow = {
  id: string; entity_type: string; entity_id: string;
  reason: string; details: string | null; status: string; resolved_at: string | null; created_at: string;
  target_user_id: string | null; target_name: string | null;
};
type AuditRow = { id: string; action: string; target_type: string | null; target_id: string | null; detail: unknown; created_at: string };
type ToolOverride = { slug: string; disabled: boolean; reason: string | null; updated_at: string };

async function moderation(view: string) {
  const res = await fetch(`/api/admin/moderation?view=${view}`, { cache: "no-store" });
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || "Request failed.");
  return res.json();
}

async function act(payload: Record<string, unknown>) {
  const res = await fetch("/api/admin/moderation", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error || "Action failed.");
  return body;
}

export function ModerationPanel() {
  const [tab, setTab] = useState<"reports" | "tools" | "audit">("reports");
  const [reports, setReports] = useState<ReportRow[]>([]);
  const [tools, setTools] = useState<ToolOverride[]>([]);
  const [audit, setAudit] = useState<AuditRow[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const refresh = useCallback(async () => {
    setBusy(true);
    try {
      const [r, t, a] = await Promise.all([moderation("reports"), moderation("tools"), moderation("audit")]);
      setReports(r.reports ?? []);
      setTools(t.tools ?? []);
      setAudit(a.audit ?? []);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not load moderation data.");
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  async function run(payload: Record<string, unknown>) {
    setBusy(true);
    setMessage("");
    try {
      await act(payload);
      setMessage("Action applied and written to the audit log.");
      await refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Action failed.");
    } finally {
      setBusy(false);
    }
  }

  const disabledSlugs = new Set(tools.filter((t) => t.disabled).map((t) => t.slug));

  return (
    <section className="mt-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="grid h-8 w-8 place-items-center rounded-xl bg-amber/12 text-amber"><Gavel size={15} /></span>
          <h2 className="font-display text-base font-semibold text-white/95">Moderation</h2>
        </div>
        <button type="button" onClick={() => void refresh()} disabled={busy} className="pill cursor-pointer hover:border-lime/40">
          <RefreshCw size={11} className={busy ? "animate-spin" : ""} /> Refresh
        </button>
      </div>

      <div className="mt-4 flex gap-1.5" role="tablist" aria-label="Moderation views">
        {([["reports", "Reports"], ["tools", "Tools"], ["audit", "Audit log"]] as const).map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
            className={cn("pill cursor-pointer", tab === key ? "border-lime/40 bg-lime/15 text-white" : "hover:border-white/15")}
          >
            {label}
          </button>
        ))}
      </div>

      {message && (
        <p className={cn("mt-3 rounded-xl border px-3.5 py-2.5 text-[11px]", message.includes("applied") ? "border-mint/25 bg-mint/10 text-mint" : "border-rose/25 bg-rose/10 text-rose")}>
          {message}
        </p>
      )}

      {tab === "reports" && (
        <div className="mt-4 space-y-3">
          {reports.length === 0 && <p className="rounded-2xl border border-line bg-white/[0.02] p-4 text-xs text-dim">No reports in the queue. The review queue stays empty until users file reports.</p>}
          {reports.map((report) => (
            <div key={report.id} className="rounded-2xl border border-line bg-white/[0.02] p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="flex items-center gap-2 text-xs font-semibold text-white">
                    <Flag size={12} className="text-amber" /> {report.reason}
                    <span className={cn("rounded-full border px-2 py-0.5 text-[9px] uppercase tracking-wider",
                      report.status === "open" ? "border-amber/30 bg-amber/10 text-amber" : report.status === "actioned" ? "border-mint/30 bg-mint/10 text-mint" : "border-line text-dim")}>
                      {report.status}
                    </span>
                  </p>
                  <p className="mt-1 text-[10px] text-dim">
                    {new Date(report.created_at).toLocaleString()} · against {report.target_name ?? "unknown user"} · {report.entity_type}
                  </p>
                  {report.details && <p className="mt-1.5 text-[11px] text-muted">{report.details}</p>}
                  {report.resolved_at && <p className="mt-1 text-[10px] text-dim">Resolved {new Date(report.resolved_at).toLocaleString()}</p>}
                </div>
                {report.status === "open" && (
                  <div className="flex shrink-0 flex-wrap gap-1.5">
                    <button type="button" disabled={busy} className="pill cursor-pointer hover:border-mint/40"
                      onClick={() => {
                        const note = window.prompt("Resolution note (optional):") ?? undefined;
                        void run({ action: "resolve_report", reportId: report.id, status: "actioned", note });
                      }}>
                      <Check size={11} /> Actioned
                    </button>
                    <button type="button" disabled={busy} className="pill cursor-pointer hover:border-white/20"
                      onClick={() => {
                        const note = window.prompt("Dismissal note (optional):") ?? undefined;
                        void run({ action: "resolve_report", reportId: report.id, status: "dismissed", note });
                      }}>
                      Dismiss
                    </button>
                    {report.target_user_id && (
                      <>
                        <button type="button" disabled={busy} className="pill cursor-pointer !text-rose hover:border-rose/40"
                          onClick={() => {
                            const reason = window.prompt("Suspension reason (3+ characters):");
                            if (reason && reason.trim().length >= 3) void run({ action: "suspend_user", userId: report.target_user_id, reason: reason.trim() });
                          }}>
                          <Ban size={11} /> Suspend user
                        </button>
                        <button type="button" disabled={busy} className="pill cursor-pointer hover:border-mint/40"
                          onClick={() => void run({ action: "unsuspend_user", userId: report.target_user_id })}>
                          <ShieldCheck size={11} /> Reinstate
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "tools" && (
        <div className="mt-4 space-y-3">
          <p className="text-[11px] text-muted">Disable a tool to stop new runs while keeping the page honest about the state. Re-enable at any time.</p>
          {TOOLS.map((tool) => {
            const override = tools.find((t) => t.slug === tool.slug);
            const isDisabled = disabledSlugs.has(tool.slug);
            return (
              <div key={tool.slug} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white/[0.02] p-4">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-white">{tool.name} <span className="text-dim">· {tool.slug}</span></p>
                  <p className={cn("mt-0.5 text-[10px]", isDisabled ? "text-rose" : "text-mint")}>
                    {isDisabled ? `Disabled — ${override?.reason || "no reason recorded"}` : "Available"}
                  </p>
                </div>
                {isDisabled ? (
                  <button type="button" disabled={busy} className="pill cursor-pointer hover:border-mint/40" onClick={() => void run({ action: "enable_tool", slug: tool.slug })}>
                    <ShieldCheck size={11} /> Enable
                  </button>
                ) : (
                  <button type="button" disabled={busy} className="pill cursor-pointer !text-rose hover:border-rose/40"
                    onClick={() => {
                      const reason = window.prompt(`Why disable ${tool.name}? (3+ characters):`);
                      if (reason && reason.trim().length >= 3) void run({ action: "disable_tool", slug: tool.slug, reason: reason.trim() });
                    }}>
                    <ShieldOff size={11} /> Disable
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {tab === "audit" && (
        <div className="mt-4 space-y-2">
          {audit.length === 0 && <p className="rounded-2xl border border-line bg-white/[0.02] p-4 text-xs text-dim">No audit entries yet. Every moderation and screening action is recorded here.</p>}
          {audit.map((entry) => (
            <div key={entry.id} className="flex items-start gap-3 rounded-xl border border-line bg-white/[0.02] px-3.5 py-2.5">
              <Wrench size={12} className="mt-0.5 shrink-0 text-lime" />
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-white">{entry.action} <span className="text-dim">· {entry.target_type ?? "-"} {entry.target_id ? `· ${String(entry.target_id).slice(0, 8)}` : ""}</span></p>
                <p className="text-[9px] text-dim">{new Date(entry.created_at).toLocaleString()}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {busy && <LoaderCircle size={14} className="mt-3 animate-spin text-lime" />}
    </section>
  );
}
