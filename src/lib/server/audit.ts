import { createAdminClient } from "@/lib/supabase/admin";

/** Append-only moderation/admin audit trail (service-role writes only). */
export async function writeAudit(entry: {
  actorId: string | null;
  action: string;
  targetType?: string;
  targetId?: string;
  detail?: Record<string, unknown>;
}): Promise<void> {
  try {
    const admin = createAdminClient();
    await admin.from("audit_log").insert({
      actor_id: entry.actorId,
      action: entry.action,
      target_type: entry.targetType ?? null,
      target_id: entry.targetId ?? null,
      detail: entry.detail ?? null,
    });
  } catch {
    // audit must never take down the request path; failures surface in logs
    console.error("audit_log write failed", entry.action);
  }
}
