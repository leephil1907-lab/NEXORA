import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { writeAudit } from "@/lib/server/audit";

export const runtime = "nodejs";

const deleteSchema = z.object({ confirm: z.literal("DELETE") });

/**
 * DELETE /api/account — full account + data deletion (privacy policy flow).
 * Removes storage assets, generations, reports and ledger rows, then the
 * profile and the auth user. (Runtime ledger rows are append-only; account
 * erasure is the documented exception — see the privacy policy.)
 */
export async function DELETE(request: Request) {
  let supabase;
  try { supabase = await createClient(); } catch {
    return NextResponse.json({ error: "Authentication service is unavailable." }, { status: 503 });
  }
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in to delete your account." }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = deleteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Type "DELETE" to confirm account deletion.' }, { status: 422 });
  }

  const admin = createAdminClient();

  // list + remove user's stored assets (inputs and outputs)
  const prefixes = [`${user.id}/`];
  const removed: string[] = [];
  for (const prefix of prefixes) {
    const { data: files } = await admin.storage.from("lumi-assets").list(prefix, { limit: 1000 });
    if (files && files.length > 0) {
      await admin.storage.from("lumi-assets").remove(files.map((f) => `${prefix}${f.name}`));
      removed.push(...files.map((f) => f.name));
    }
    // generation outputs live under {userId}/{jobId}/…
    const { data: jobs } = await admin.from("generations").select("id").eq("user_id", user.id);
    for (const job of jobs ?? []) {
      const { data: jobFiles } = await admin.storage.from("lumi-assets").list(`${user.id}/${job.id}`, { limit: 50 });
      if (jobFiles && jobFiles.length > 0) {
        await admin.storage.from("lumi-assets").remove(jobFiles.map((f) => `${user.id}/${job.id}/${f.name}`));
      }
    }
  }

  await admin.from("generations").delete().eq("user_id", user.id);
  await admin.from("reports").delete().eq("reporter_id", user.id);
  await admin.from("credit_ledger").delete().eq("user_id", user.id);
  await admin.from("profiles").delete().eq("id", user.id);

  await writeAudit({
    actorId: user.id,
    action: "account_deleted",
    targetType: "user",
    targetId: user.id,
    detail: { assetsRemoved: removed.length },
  });

  // profile row is removed by cascade when the auth user goes; delete auth user last
  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) {
    return NextResponse.json({ error: "Data removed, but the login record could not be deleted. Contact support to finish." }, { status: 500 });
  }
  return NextResponse.json({ ok: true, assetsRemoved: removed.length });
}
