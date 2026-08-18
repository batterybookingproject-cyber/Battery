import { createServiceRoleClient } from "@/lib/supabase/server";
import { isSupabaseConfigured, hasServiceRole } from "@/lib/supabase/config";
import type { Json } from "@/types/database";

/**
 * Immutable audit trail (documentation sections 9 and 16).
 *
 * audit_logs has no INSERT policy, so this must run with the service role.
 * It also has no UPDATE or DELETE policy at all, which is what makes the trail
 * immutable — not even a super admin can rewrite it through the API.
 *
 * Never throws: an audit write failing must not roll back the operation it was
 * describing, but it does get logged loudly so the gap is visible.
 */
export async function recordAudit(entry: {
  actorId: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  oldValue?: unknown;
  newValue?: unknown;
}): Promise<void> {
  if (!isSupabaseConfigured || !hasServiceRole) return;

  try {
    const admin = createServiceRoleClient();
    const { error } = await admin.from("audit_logs").insert({
      actor_id: entry.actorId,
      action: entry.action,
      entity_type: entry.entityType,
      entity_id: entry.entityId ?? null,
      old_value: (entry.oldValue ?? null) as Json,
      new_value: (entry.newValue ?? null) as Json,
    });
    if (error) console.error(`[audit] could not record ${entry.action}: ${error.message}`);
  } catch (error) {
    console.error(`[audit] could not record ${entry.action}:`, error);
  }
}
