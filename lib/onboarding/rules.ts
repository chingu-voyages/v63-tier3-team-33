export const ONBOARDING_STEPS = [
  { key: "organisation", label: "Organisation Setup", path: "/onboarding/organisation" },
  { key: "brand", label: "Brand Customization", path: "/onboarding/brand" },
  { key: "event-settings", label: "Event Settings", path: "/onboarding/event-settings" },
] as const;

export type OnboardingStepKey = (typeof ONBOARDING_STEPS)[number]["key"];

export type OnboardingProgress = { organisationSaved: boolean; brandingSaved: boolean; eventSettingsSaved: boolean };

/**
 * The first onboarding step that isn't finished yet, as a path. Once Organisation
 * Setup, Brand Customization and Event Settings are saved, go to the dashboard.
 */
export function nextOnboardingPath(progress: OnboardingProgress): string {
  return pendingOnboardingStep(progress)?.path ?? "/dashboard";
}

/** The first unfinished onboarding step, or undefined once all three are saved. */
export function pendingOnboardingStep(progress: OnboardingProgress): (typeof ONBOARDING_STEPS)[number] | undefined {
  if (!progress.organisationSaved) return ONBOARDING_STEPS[0];
  if (!progress.brandingSaved) return ONBOARDING_STEPS[1];
  if (!progress.eventSettingsSaved) return ONBOARDING_STEPS[2];
  return undefined;
}

/**
 * Added to an onboarding URL when an organizer was sent there because they tried
 * to create an event before finishing setup, so the step can say why.
 */
export const SETUP_REQUIRED_PARAM = "required";

export function setupRequiredPath(stepPath: string): string {
  return `${stepPath}?${SETUP_REQUIRED_PARAM}=event`;
}

export const ORGANISATION_TYPES = [
  { value: "event_management", label: "Event Management Company" },
  { value: "corporate", label: "Corporate Organisation" },
  { value: "educational", label: "Educational Institution" },
  { value: "non_profit", label: "Non-Profit Organisation" },
  { value: "government", label: "Government Agency" },
  { value: "community", label: "Community Organisation" },
  { value: "other", label: "Other" },
] as const;

// Not in the ticket; matches the profile name limit.
export const ORGANISATION_NAME_MAX_LENGTH = 100;
export const ABOUT_MAX_LENGTH = 500;

export type OrganisationInput = {
  name: string;
  type: string;
  website: string;
  about: string;
};

export type OrganisationErrors = Partial<Record<keyof OrganisationInput, string>>;

export const ORGANISATION_MESSAGES = {
  nameMissing: "Enter your organisation's name.",
  nameTooLong: `Organisation name must be ${ORGANISATION_NAME_MAX_LENGTH} characters or fewer.`,
  typeMissing: "Choose your organisation type.",
  websiteInvalid: "Enter a valid website address, like https://www.example.com.",
  aboutTooLong: `Keep this to ${ABOUT_MAX_LENGTH} characters or fewer.`,
  saveFailed: "We couldn't save your organisation. Please try again.",
} as const;

export function isOrganisationType(value: unknown): boolean {
  return ORGANISATION_TYPES.some((type) => type.value === value);
}

// Accept "acme.com" as well as "https://acme.com", and always save a full link.
export function normaliseWebsite(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  return /^[a-z][a-z\d+.-]*:/i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

export function isValidWebsite(website: string): boolean {
  let url: URL;
  try {
    url = new URL(website);
  } catch {
    return false;
  }
  const host = url.hostname;
  return (
    (url.protocol === "https:" || url.protocol === "http:") &&
    host.includes(".") &&
    !host.startsWith(".") &&
    !host.endsWith(".")
  );
}

export function readOrganisationForm(formData: FormData): OrganisationInput {
  const field = (name: string) => String(formData.get(name) ?? "");
  return {
    name: field("name").trim(),
    type: field("type"),
    website: normaliseWebsite(field("website")),
    about: field("about").trim(),
  };
}

export function validateOrganisation(input: OrganisationInput): OrganisationErrors {
  const errors: OrganisationErrors = {};

  if (!input.name) {
    errors.name = ORGANISATION_MESSAGES.nameMissing;
  } else if (input.name.length > ORGANISATION_NAME_MAX_LENGTH) {
    errors.name = ORGANISATION_MESSAGES.nameTooLong;
  }

  if (!isOrganisationType(input.type)) errors.type = ORGANISATION_MESSAGES.typeMissing;

  if (input.website && !isValidWebsite(input.website)) errors.website = ORGANISATION_MESSAGES.websiteInvalid;

  if (input.about.length > ABOUT_MAX_LENGTH) errors.about = ORGANISATION_MESSAGES.aboutTooLong;

  return errors;
}
