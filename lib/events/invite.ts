import "server-only";
import { createClient } from "@/lib/supabase/server";
import { invitePath } from "@/lib/qr/rules";

/**
 * The invite path for one of the organizer's events, or null.
 * Row-level security already hides other organizers' events.
 */
export async function getInvitePath(ownerId: string, eventId: string): Promise<string | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("events").select("invite_token")
    .eq("owner_id", ownerId).eq("id", eventId).maybeSingle<{ invite_token: string }>();
  if (error) throw new Error(`Could not load invite: ${error.message}`);
  return data ? invitePath(data.invite_token) : null;
}

/**
 * Replaces the invite token, so every QR code shared earlier stops working.
 * The database function checks ownership; returns false for anyone else's event.
 */
export async function rotateInvite(eventId: string): Promise<boolean> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("rotate_event_invite", { target_event: eventId });
  if (error) throw new Error(`Could not rotate invite: ${error.message}`);
  return typeof data === "string" && data.length > 0;
}

/** Adds the signed-in guest to the invite's event. Returns the registration ID, or null if not allowed. */
export async function claimInvite(token: string): Promise<string | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("claim_event_invite", { invite: token });
  if (error) throw new Error(`Could not claim invite: ${error.message}`);
  return typeof data === "string" && data ? data : null;
}
