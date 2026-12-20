import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

type RecoverySession = { userId: string; sessionId: string };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function recoverySession(claims: { sub?: unknown; session_id?: unknown } | null | undefined): RecoverySession | null {
  if (typeof claims?.sub !== "string" || !UUID.test(claims.sub)) return null;
  if (typeof claims.session_id !== "string" || !UUID.test(claims.session_id)) return null;
  return { userId: claims.sub, sessionId: claims.session_id };
}

async function recoveryGrant(
  action: "issue" | "has" | "consume",
  session: RecoverySession,
): Promise<boolean> {
  const { data, error } = await createAdminClient().rpc(`${action}_password_recovery_grant`, {
    p_user_id: session.userId,
    p_session_id: session.sessionId,
  });
  if (error || typeof data !== "boolean") throw new Error("Recovery authorization unavailable");
  return data;
}

export function issueRecoveryGrant(session: RecoverySession): Promise<boolean> {
  return recoveryGrant("issue", session);
}

export function hasRecoveryGrant(session: RecoverySession): Promise<boolean> {
  return recoveryGrant("has", session);
}

export function consumeRecoveryGrant(session: RecoverySession): Promise<boolean> {
  return recoveryGrant("consume", session);
}
