// The save step for Brand Customization. It decides what to do and in what order,
// and does no database or storage calls itself. The BrandingStore it's given does
// those. lib/onboarding/data.ts provides the Supabase store. Keeping the decisions
// here lets the success and failure paths be unit tested
// (branding-save.test.ts).

import { logoStoragePath, planLogoChange, type BrandingInput, type LogoUpload } from "./branding-rules.ts";

export type SaveBrandingResult =
  | { ok: true }
  | { ok: false; reason: "no-organisation" | "invalid-logo" | "failed" };

export type CurrentOrganisation = { organisationId: string; logoPath: string | null };

/**
 * What a save needs from the database and storage. Each adapter logs its own
 * errors, so each method only reports whether it worked.
 */
export type BrandingStore = {
  /** `organisation` is null when the read worked but there's no organisation yet. */
  findOrganisation(ownerId: string): Promise<{ ok: true; organisation: CurrentOrganisation | null } | { ok: false }>;
  uploadLogo(path: string, file: File): Promise<boolean>;
  /**
   * True only if exactly one row was updated. The row matches only while its logo
   * is still `expectedLogoPath`, so a concurrent logo change makes this false.
   */
  updateBranding(update: {
    organisationId: string;
    expectedLogoPath: string | null;
    branding: BrandingInput;
    logoPath: string | null;
  }): Promise<boolean>;
  deleteLogos(paths: string[]): Promise<void>;
};

export type BrandingSaveInput = {
  ownerId: string;
  branding: BrandingInput;
  logo: LogoUpload;
  /** A fresh random id for a new logo's file name. Passed in so tests can fix it. */
  fileId: string;
};

export async function runBrandingSave(store: BrandingStore, input: BrandingSaveInput): Promise<SaveBrandingResult> {
  const { ownerId, branding, logo, fileId } = input;

  const found = await store.findOrganisation(ownerId);
  if (!found.ok) return { ok: false, reason: "failed" };
  // Step 1 comes first, so there's always an organisation to attach the branding to.
  if (!found.organisation) return { ok: false, reason: "no-organisation" };
  const current = found.organisation;

  const uploadPath = logo.file ? logoStoragePath(ownerId, logo.file.type, fileId) : null;
  if (logo.file && !uploadPath) return { ok: false, reason: "invalid-logo" };
  const plan = planLogoChange(current.logoPath, logo, uploadPath);

  // The new file goes up first, so the row never points at a file that doesn't exist.
  if (logo.file && plan.uploadPath) {
    const uploaded = await store.uploadLogo(plan.uploadPath, logo.file);
    if (!uploaded) return { ok: false, reason: "failed" };
  }

  const saved = await store.updateBranding({
    organisationId: current.organisationId,
    expectedLogoPath: current.logoPath,
    branding,
    logoPath: plan.nextPath,
  });
  if (!saved) {
    // Nothing points at the new file, so remove it rather than leave it behind.
    // The old logo is untouched.
    if (plan.uploadPath) await store.deleteLogos([plan.uploadPath]);
    return { ok: false, reason: "failed" };
  }

  // The row no longer points at the replaced logo, so the file can go.
  if (plan.removePath) await store.deleteLogos([plan.removePath]);
  return { ok: true };
}
