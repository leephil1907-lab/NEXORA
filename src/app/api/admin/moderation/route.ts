import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { writeAudit } from "@/lib/server/audit";

export const runtime = "nodejs";

type AdminAccess =
  | { ok: true; user: { id: string }; admin: ReturnType<typeof createAdminClient> }
  | { ok: false; response: NextResponse };

async function requireAdmin(): Promise<AdminAccess> {
  let supabase;
  try { supabase = await createClient(); } catch {
    return { ok: false, response: NextResponse.json({ error: "Authentication service is unavailable." }, { status: 503 }) };
  }
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, response: NextResponse.json({ error: "Sign in first." }, { status: 401 }) };
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (profile?.role !== "admin") {
    return { ok: false, response: NextResponse.json({ error: "Administrator access is required." }, { status: 403 }) };
  }
  return { ok: true, user, admin: createAdminClient() };
}

const actionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("suspend_user"), userId: z.string().uuid(), reason: z.string().trim().min(3).max(300) }),
  z.object({ action: z.literal("unsuspend_user"), userId: z.string().uuid() }),
  z.object({ action: z.literal("disable_tool"), slug: z.string().trim().min(1).max(60), reason: z.string().trim().min(3).max(300) }),
  z.object({ action: z.literal("enable_tool"), slug: z.string().trim().min(1).max(60) }),
  z.object({
    action: z.literal("resolve_report"),
    reportId: z.string().uuid(),
    status: z.enum(["actioned", "dismissed"]),
    note: z.string().trim().max(500).optional(),
  }),
]);

/** GET /api/admin/moderation?view=reports|audit|tools */
export async function GET(request: Request) {
  const access = await requireAdmin();
  if (!access.ok) return access.response;
  const view = new URL(request.url).searchParams.get("view") || "reports";
  const admin = access.admin;

  if (view === "audit") {
    const { data } = await admin.from("audit_log").select("*").order("created_at", { ascending: false }).limit(60);
    return NextResponse.json({ audit: data ?? [] });
  }
  if (view === "tools") {
    const { data } = await admin.from("tool_overrides").select("*").order("updated_at", { ascending: false });
    return NextResponse.json({ tools: data ?? [] });
  }
  const { data: reports } = await admin
    .from("reports")
    .select("id, entity_type, entity_id, reason, details, status, reviewed_by, resolved_at, created_at")
    .order("created_at", { ascending: false })
    .limit(100);
  const rows = reports ?? [];
  // resolve generation entities to their owning user for the queue view
  const genIds = rows.filter((r) => r.entity_type === "generation").map((r) => r.entity_id);
  const genOwners = new Map<string, string>();
  if (genIds.length > 0) {
    const { data: gens } = await admin.from("generations").select("id, user_id").in("id", genIds);
    for (const g of gens ?? []) genOwners.set(g.id, g.user_id);
  }
  const targetOf = (r: { entity_type: string; entity_id: string }) =>
    r.entity_type === "generation" ? genOwners.get(r.entity_id) ?? null : r.entity_id;
  const ids = new Set<string>();
  for (const r of rows) {
    const t = targetOf(r);
    if (t) ids.add(t);
  }
  const names = new Map<string, string>();
  if (ids.size > 0) {
    const { data: profiles } = await admin.from("profiles").select("id, display_name").in("id", [...ids]);
    for (const p of profiles ?? []) names.set(p.id, p.display_name ?? "unknown");
  }
  return NextResponse.json({
    reports: rows.map((r) => {
      const target = targetOf(r);
      return { ...r, target_user_id: target, target_name: target ? names.get(target) ?? null : null };
    }),
  });
}

/** POST /api/admin/moderation — moderation actions, each one audited. */
export async function POST(request: Request) {
  const access = await requireAdmin();
  if (!access.ok) return access.response;
  const body = await request.json().catch(() => null);
  const parsed = actionSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid moderation action.", details: parsed.error.flatten() }, { status: 422 });
  const action = parsed.data;
  const admin = access.admin;

  switch (action.action) {
    case "suspend_user": {
      const { error } = await admin.from("profiles")
        .update({ suspended_at: new Date().toISOString(), suspended_reason: action.reason, updated_at: new Date().toISOString() })
        .eq("id", action.userId);
      if (error) return NextResponse.json({ error: "Suspension could not be saved." }, { status: 500 });
      await admin.auth.admin.updateUserById(action.userId, { ban_duration: "87600h" }).catch(() => undefined);
      await writeAudit({ actorId: access.user.id, action: "suspend_user", targetType: "user", targetId: action.userId, detail: { reason: action.reason } });
      return NextResponse.json({ ok: true });
    }
    case "unsuspend_user": {
      const { error } = await admin.from("profiles")
        .update({ suspended_at: null, suspended_reason: null, updated_at: new Date().toISOString() })
        .eq("id", action.userId);
      if (error) return NextResponse.json({ error: "Reinstatement could not be saved." }, { status: 500 });
      await admin.auth.admin.updateUserById(action.userId, { ban_duration: "none" }).catch(() => undefined);
      await writeAudit({ actorId: access.user.id, action: "unsuspend_user", targetType: "user", targetId: action.userId });
      return NextResponse.json({ ok: true });
    }
    case "disable_tool": {
      const { error } = await admin.from("tool_overrides")
        .upsert({ slug: action.slug, disabled: true, reason: action.reason, updated_at: new Date().toISOString() }, { onConflict: "slug" });
      if (error) return NextResponse.json({ error: "Tool state could not be saved." }, { status: 500 });
      await writeAudit({ actorId: access.user.id, action: "disable_tool", targetType: "tool", targetId: action.slug, detail: { reason: action.reason } });
      return NextResponse.json({ ok: true });
    }
    case "enable_tool": {
      const { error } = await admin.from("tool_overrides")
        .upsert({ slug: action.slug, disabled: false, reason: null, updated_at: new Date().toISOString() }, { onConflict: "slug" });
      if (error) return NextResponse.json({ error: "Tool state could not be saved." }, { status: 500 });
      await writeAudit({ actorId: access.user.id, action: "enable_tool", targetType: "tool", targetId: action.slug });
      return NextResponse.json({ ok: true });
    }
    case "resolve_report": {
      const { data: report } = await admin.from("reports").select("id").eq("id", action.reportId).single();
      if (!report) return NextResponse.json({ error: "Report not found." }, { status: 404 });
      const { error } = await admin.from("reports")
        .update({ status: action.status, reviewed_by: access.user.id, resolved_at: new Date().toISOString() })
        .eq("id", action.reportId);
      if (error) return NextResponse.json({ error: "Report could not be updated." }, { status: 500 });
      await writeAudit({
        actorId: access.user.id, action: `resolve_report_${action.status}`, targetType: "report", targetId: action.reportId,
        detail: { note: action.note ?? null },
      });
      return NextResponse.json({ ok: true });
    }
  }
}
