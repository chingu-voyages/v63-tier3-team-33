import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { LOGO_BUCKET, type BrandingInput, type LogoUpload } from "./branding-rules";
import { runBrandingSave, type BrandingStore, type SaveBrandingResult } from "./branding-save";
import type { EventSettingsInput } from "./event-settings-rules";
import type { OrganisationInput } from "./rules";

export type { SaveBrandingResult } from "./branding-save";

// Every read and write runs as the signed-in user (see lib/supabase/server.ts), so
// the RLS policies in supabase/migrations/*_organisations_and_branding.sql decide
// what each person can see and change. There is one organisation per Organizer.

export type SaveOrganisationResult = { ok: true; organisationId: string } | { ok: false };

export type SavedBranding = BrandingInput & { logoUrl: string | null };

type OrganisationRow = { name: string; type: string; website: string | null; about: string };

type BrandingRow = {
  brand_name: string | null;
  primary_color: string | null;
  secondary_color: string | null;
  font: string | null;
  logo_path: string | null;
  branding_saved_at: string | null;
};

export async function getOrganisation(ownerId: string): Promise<OrganisationInput | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("organisations")
    .select("name, type, website, about")
    .eq("owner_id", ownerId)
    .maybeSingle<OrganisationRow>();
  // A failed read must not look like "no organisation", or Step 1 would ask for everything again.
  if (error) throw new Error(`Could not load the organisation: ${error.message}`);
  if (!data) return null;
  return { name: data.name, type: data.type, website: data.website ?? "", about: data.about };
}

export async function saveOrganisation(ownerId: string, details: OrganisationInput): Promise<SaveOrganisationResult> {
  const supabase = await createClient();
  // Upsert on owner_id, so saving again updates the same row. Only the columns
  // listed here are written, which leaves the Step 2 branding alone.
  const { data, error } = await supabase
    .from("organisations")
    .upsert(
      {
        owner_id: ownerId,
        name: details.name,
        type: details.type,
        website: details.website || null,
        about: details.about,
      },
      { onConflict: "owner_id" },
    )
    .select("id")
    .single<{ id: string }>();
  if (error || !data) {
    logFailure("save the organisation", error);
    return { ok: false };
  }
  return { ok: true, organisationId: data.id };
}

export async function getBranding(ownerId: string): Promise<SavedBranding | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("organisations")
    .select("brand_name, primary_color, secondary_color, font, logo_path, branding_saved_at")
    .eq("owner_id", ownerId)
    .maybeSingle<BrandingRow>();
  if (error) throw new Error(`Could not load the branding: ${error.message}`);
  // Not saved yet (or no organisation): the page shows the defaults instead.
  if (!data?.branding_saved_at || !data.brand_name || !data.primary_color || !data.secondary_color || !data.font) {
    return null;
  }
  return {
    brandName: data.brand_name,
    primaryColor: data.primary_color,
    secondaryColor: data.secondary_color,
    font: data.font,
    logoUrl: logoUrlFor(supabase, data.logo_path),
  };
}

export async function saveBranding(
  ownerId: string,
  branding: BrandingInput,
  logo: LogoUpload,
): Promise<SaveBrandingResult> {
  const supabase = await createClient();
  return runBrandingSave(brandingStore(supabase), { ownerId, branding, logo, fileId: crypto.randomUUID() });
}

// The Supabase side of a save. Each call goes through the signed-in user's session,
// so the storage and table policies apply to every one of them.
function brandingStore(supabase: SupabaseClient): BrandingStore {
  return {
    async findOrganisation(ownerId) {
      const { data, error } = await supabase
        .from("organisations")
        .select("id, logo_path")
        .eq("owner_id", ownerId)
        .maybeSingle<{ id: string; logo_path: string | null }>();
      if (error) {
        logFailure("read the organisation", error);
        return { ok: false };
      }
      return { ok: true, organisation: data ? { organisationId: data.id, logoPath: data.logo_path } : null };
    },

    async uploadLogo(path, file) {
      const { error } = await supabase.storage
        .from(LOGO_BUCKET)
        .upload(path, file, { contentType: file.type, cacheControl: "3600", upsert: false });
      if (error) logFailure("upload the logo", error);
      return !error;
    },

    async updateBranding({ organisationId, expectedLogoPath, branding, logoPath }) {
      // The row only matches while the logo is still the one that was read. If another
      // save changed it in the meantime, nothing matches and the caller removes its upload.
      const query = supabase
        .from("organisations")
        .update({
          brand_name: branding.brandName,
          primary_color: branding.primaryColor,
          secondary_color: branding.secondaryColor,
          font: branding.font,
          logo_path: logoPath,
          branding_saved_at: new Date().toISOString(),
        })
        .eq("id", organisationId);
      const unchangedLogo =
        expectedLogoPath === null ? query.is("logo_path", null) : query.eq("logo_path", expectedLogoPath);
      const { data, error } = await unchangedLogo.select("id");
      if (error) logFailure("save the branding", error);
      return !error && (data?.length ?? 0) > 0;
    },

    async deleteLogos(paths) {
      const { error } = await supabase.storage.from(LOGO_BUCKET).remove(paths);
      if (error) logFailure("delete a logo", error);
    },
  };
}

function logoUrlFor(supabase: SupabaseClient, path: string | null): string | null {
  return path ? supabase.storage.from(LOGO_BUCKET).getPublicUrl(path).data.publicUrl : null;
}

// Details go to the server log only. The person sees a generic message.
function logFailure(action: string, error: { message: string } | null): void {
  console.error(`[onboarding] Could not ${action}: ${error?.message ?? "unknown error"}`);
}

export async function getEventSettings(ownerId: string): Promise<EventSettingsInput | null> {
  void ownerId;
  return null;
}

// Placeholder until the event settings columns exist (DB ticket). The real save
// should also mark all three onboarding steps complete (SCRUM-15 AC10, AC11).
export async function saveEventSettings(ownerId: string, settings: EventSettingsInput): Promise<{ ok: boolean }> {
  void ownerId;
  void settings;
  return { ok: true };
}
