"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { getEvent } from "@/lib/events/data";
import {
  BRANDING_MESSAGES, LOGO_BUCKET, logoContentMatches, logoStoragePath,
  planLogoChange, readLogoUpload, validateLogo,
} from "@/lib/onboarding/branding-rules";
import { readEventQrColors } from "@/lib/qr/branding";
import { createClient } from "@/lib/supabase/server";

export type EventBrandingState = { message?: string };

export async function saveEventBranding(eventId: string, _previous: EventBrandingState, form: FormData): Promise<EventBrandingState> {
  const user = await requireUser("manager", "admin");
  const event = await getEvent(user.id, eventId);
  if (!event) return { message: "This event could not be found." };
  const { colors, error } = readEventQrColors(form);
  if (error) return { message: error };
  const logo = readLogoUpload(form);
  if (logo.file) {
    const invalid = validateLogo(logo.file);
    if (invalid) return { message: invalid };
    if (!await logoContentMatches(logo.file)) return { message: BRANDING_MESSAGES.logoContent };
  }

  const uploadPath = logo.file ? logoStoragePath(`${user.id}/events/${event.id}`, logo.file.type, crypto.randomUUID()) : null;
  if (logo.file && !uploadPath) return { message: BRANDING_MESSAGES.logoType };
  const plan = planLogoChange(event.qr_logo_path, logo, uploadPath);
  const supabase = await createClient();
  const bucket = supabase.storage.from(LOGO_BUCKET);
  if (logo.file && plan.uploadPath) {
    const { error: uploadError } = await bucket.upload(plan.uploadPath, logo.file, {
      contentType: logo.file.type, cacheControl: "3600", upsert: false,
    });
    if (uploadError) {
      console.error("[event branding] Could not upload logo:", uploadError);
      return { message: "Could not upload the event logo. Please try again." };
    }
  }

  const update = supabase.from("events").update({
    qr_primary_color: colors.primary, qr_secondary_color: colors.secondary, qr_logo_path: plan.nextPath,
  }).eq("id", event.id).eq("owner_id", user.id);
  const unchanged = event.qr_logo_path === null ? update.is("qr_logo_path", null) : update.eq("qr_logo_path", event.qr_logo_path);
  const { data, error: saveError } = await unchanged.select("id").maybeSingle<{ id: string }>();
  if (saveError || !data) {
    console.error("[event branding] Could not save event branding:", saveError ?? "event changed");
    if (plan.uploadPath) {
      const { error: cleanupError } = await bucket.remove([plan.uploadPath]);
      if (cleanupError) console.error("[event branding] Could not remove unused logo:", cleanupError);
    }
    return { message: "Could not save event branding. It may have changed; reload and try again." };
  }

  revalidatePath(`/events/${event.id}`);
  revalidatePath(`/events/${event.id}/scan`);
  revalidatePath("/dashboard");
  if (plan.removePath) {
    const { error: cleanupError } = await bucket.remove([plan.removePath]);
    if (cleanupError) {
      console.error("[event branding] Could not remove old logo:", cleanupError);
      return { message: "Branding was saved, but the old logo could not be removed from storage." };
    }
  }
  redirect(`/events/${event.id}?saved=branding`);
}
