import "server-only";
import type { BrandingInput, LogoUpload } from "./branding-rules";
import type { EventSettingsInput } from "./event-settings-rules";
import type { OrganisationInput } from "./rules";

// Placeholder until the organisations table and logo storage exist (separate DB ticket):
// nothing is saved yet. The DB ticket fills in these functions; callers don't change.
// Saves should upsert on the owner so resuming never creates a duplicate.

export type SaveOrganisationResult = { ok: true; organisationId: string } | { ok: false };

export async function getOrganisation(ownerId: string): Promise<OrganisationInput | null> {
  void ownerId;
  return null;
}

export async function saveOrganisation(
  ownerId: string,
  details: OrganisationInput,
): Promise<SaveOrganisationResult> {
  void ownerId;
  void details;
  return { ok: true, organisationId: crypto.randomUUID() };
}

export type SavedBranding = BrandingInput & { logoUrl: string | null };

export async function getBranding(ownerId: string): Promise<SavedBranding | null> {
  void ownerId;
  return null;
}

export async function saveBranding(
  ownerId: string,
  branding: BrandingInput,
  logo: LogoUpload,
): Promise<{ ok: boolean }> {
  void ownerId;
  void branding;
  void logo;
  return { ok: true };
}

export async function getEventSettings(ownerId: string): Promise<EventSettingsInput | null> {
  void ownerId;
  return null;
}

// The DB version also marks all three onboarding steps complete (AC10, AC11).
export async function saveEventSettings(ownerId: string, settings: EventSettingsInput): Promise<{ ok: boolean }> {
  void ownerId;
  void settings;
  return { ok: true };
}
