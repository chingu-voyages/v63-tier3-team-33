export const BRAND_NAME_MAX_LENGTH = 50;

export const BRAND_FONTS = [
  { value: "inter", label: "Inter (Recommended)" },
  { value: "roboto", label: "Roboto" },
  { value: "poppins", label: "Poppins" },
  { value: "open_sans", label: "Open Sans" },
  { value: "lato", label: "Lato" },
] as const;

export type BrandFont = (typeof BRAND_FONTS)[number]["value"];

export const DEFAULT_BRANDING = {
  primaryColor: "#7C3AED",
  secondaryColor: "#A78BFA",
  font: "inter",
} as const satisfies { primaryColor: string; secondaryColor: string; font: BrandFont };

export const LOGO_MAX_BYTES = 2 * 1024 * 1024;
export const LOGO_TYPES = ["image/png", "image/jpeg", "image/svg+xml"] as const;

export type BrandingInput = {
  brandName: string;
  primaryColor: string;
  secondaryColor: string;
  font: string;
};

export type BrandingErrors = Partial<Record<keyof BrandingInput | "logo", string>>;

export type LogoUpload = { file?: File; remove: boolean };

export const BRANDING_MESSAGES = {
  brandNameMissing: "Enter your brand name.",
  brandNameTooLong: `Brand name must be ${BRAND_NAME_MAX_LENGTH} characters or fewer.`,
  colorInvalid: "Enter a valid HEX colour, like #7C3AED.",
  fontMissing: "Choose a font.",
  logoType: "Upload a PNG, JPG or SVG file.",
  logoSize: "Your logo must be 2MB or smaller.",
  saveFailed: "We couldn't save your branding. Please try again.",
} as const;

export function isBrandFont(value: unknown): value is BrandFont {
  return BRAND_FONTS.some((font) => font.value === value);
}

// Accepts "7c3aed", "#7c3aed" and the short "#abc". Anything else is returned as typed so it can be shown back with an error.
export function normaliseHex(raw: string): string {
  const trimmed = raw.trim();
  const hex = trimmed.replace(/^#/, "");
  if (/^[\da-f]{3}$/i.test(hex)) return `#${[...hex].map((c) => c + c).join("")}`.toUpperCase();
  if (/^[\da-f]{6}$/i.test(hex)) return `#${hex}`.toUpperCase();
  return trimmed;
}

export function isValidHex(value: string): boolean {
  return /^#[\dA-F]{6}$/.test(value);
}

// Black or white text for a background colour, using YIQ perceived brightness.
export function readableTextColor(hex: string): "#000000" | "#FFFFFF" {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return (r * 299 + g * 587 + b * 114) / 1000 >= 128 ? "#000000" : "#FFFFFF";
}

export function validateLogo(file: { type: string; size: number }): string | undefined {
  if (!(LOGO_TYPES as readonly string[]).includes(file.type)) return BRANDING_MESSAGES.logoType;
  if (file.size > LOGO_MAX_BYTES) return BRANDING_MESSAGES.logoSize;
  return undefined;
}

export function readBrandingForm(formData: FormData): BrandingInput {
  const field = (name: string) => String(formData.get(name) ?? "");
  return {
    brandName: field("brandName").trim(),
    primaryColor: normaliseHex(field("primaryColor")),
    secondaryColor: normaliseHex(field("secondaryColor")),
    font: field("font"),
  };
}

// Browsers send an empty file when nothing was chosen, so a zero-byte file means "no new logo".
export function readLogoUpload(formData: FormData): LogoUpload {
  const logo = formData.get("logo");
  return {
    file: logo instanceof File && logo.size > 0 ? logo : undefined,
    remove: formData.get("removeLogo") === "1",
  };
}

export function validateBranding(input: BrandingInput, logo: LogoUpload): BrandingErrors {
  const errors: BrandingErrors = {};

  if (!input.brandName) {
    errors.brandName = BRANDING_MESSAGES.brandNameMissing;
  } else if (input.brandName.length > BRAND_NAME_MAX_LENGTH) {
    errors.brandName = BRANDING_MESSAGES.brandNameTooLong;
  }

  if (!isValidHex(input.primaryColor)) errors.primaryColor = BRANDING_MESSAGES.colorInvalid;
  if (!isValidHex(input.secondaryColor)) errors.secondaryColor = BRANDING_MESSAGES.colorInvalid;
  if (!isBrandFont(input.font)) errors.font = BRANDING_MESSAGES.fontMissing;

  const logoError = logo.file && validateLogo(logo.file);
  if (logoError) errors.logo = logoError;

  return errors;
}
