import type { SupabaseClient } from "@supabase/supabase-js";
import { validateEventSettings, type EventSettingsInput } from "./event-settings-rules.ts";
import type { OnboardingProgress } from "./rules.ts";

type SettingsRow = { event_settings: unknown };
type ProgressRow = { branding_saved_at: string | null; event_settings_completed_at: string | null };

export async function readEventSettings(supabase: SupabaseClient, ownerId: string): Promise<EventSettingsInput | null> {
  const { data, error } = await supabase
    .from("organisations")
    .select("event_settings")
    .eq("owner_id", ownerId)
    .maybeSingle<SettingsRow>();
  if (error) throw new Error(`Could not load event settings: ${error.message}`);
  if (!data || data.event_settings === null) return null;

  const value = data.event_settings;
  if (
    typeof value !== "object" || value === null ||
    !("categories" in value) || !Array.isArray(value.categories) ||
    !value.categories.every((category): category is string => typeof category === "string") ||
    !("currency" in value) || typeof value.currency !== "string" ||
    !("defaultTicketPrice" in value) || typeof value.defaultTicketPrice !== "string" ||
    !("timezone" in value) || typeof value.timezone !== "string" ||
    !("emailNotifications" in value) || typeof value.emailNotifications !== "boolean" ||
    !("eventReminders" in value) || typeof value.eventReminders !== "boolean" ||
    !("smsNotifications" in value) || typeof value.smsNotifications !== "boolean" ||
    !("registration" in value) || typeof value.registration !== "string" ||
    !("qrCheckIn" in value) || typeof value.qrCheckIn !== "boolean" ||
    !("trackSources" in value) || typeof value.trackSources !== "boolean"
  ) {
    throw new Error("Invalid saved event settings");
  }
  const settings: EventSettingsInput = {
    categories: value.categories,
    currency: value.currency,
    defaultTicketPrice: value.defaultTicketPrice,
    timezone: value.timezone,
    emailNotifications: value.emailNotifications,
    eventReminders: value.eventReminders,
    smsNotifications: value.smsNotifications,
    registration: value.registration,
    qrCheckIn: value.qrCheckIn,
    trackSources: value.trackSources,
  };
  if (Object.keys(validateEventSettings(settings)).length > 0) throw new Error("Invalid saved event settings");
  return settings;
}

export async function writeEventSettings(
  supabase: SupabaseClient,
  ownerId: string,
  settings: EventSettingsInput,
): Promise<{ ok: boolean }> {
  const { data, error } = await supabase
    .from("organisations")
    .update({ event_settings: settings, event_settings_completed_at: new Date().toISOString() })
    .eq("owner_id", ownerId)
    .not("branding_saved_at", "is", null)
    .select("id");
  if (error || !data?.length) {
    console.error(`[onboarding] Could not save event settings: ${error?.message ?? "no eligible organisation"}`);
    return { ok: false };
  }
  return { ok: true };
}

export async function readOnboardingProgress(supabase: SupabaseClient, ownerId: string): Promise<OnboardingProgress> {
  const { data, error } = await supabase
    .from("organisations")
    .select("branding_saved_at, event_settings_completed_at")
    .eq("owner_id", ownerId)
    .maybeSingle<ProgressRow>();
  if (error) throw new Error(`Could not read onboarding progress: ${error.message}`);
  return {
    organisationSaved: data !== null,
    brandingSaved: data?.branding_saved_at != null,
    eventSettingsSaved: data?.event_settings_completed_at != null,
  };
}
