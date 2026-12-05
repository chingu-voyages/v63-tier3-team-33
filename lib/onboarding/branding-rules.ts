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
export type LogoType = (typeof LOGO_TYPES)[number];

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
  logoContent: "That file isn't a valid PNG, JPG or SVG image.",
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

// --- Logo content and storage -------------------------------------------------

/** The Supabase Storage bucket for logos. Created by supabase/migrations/*_organisations_and_branding.sql. */
export const LOGO_BUCKET = "organisation-logos";

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const JPEG_SIGNATURE = [0xff, 0xd8, 0xff];

function startsWith(bytes: Uint8Array, signature: readonly number[]): boolean {
  return signature.every((byte, index) => bytes[index] === byte);
}

/**
 * SVG is XML, so a file can carry script. A logo is only shown in an <img> (which
 * never runs scripts), but the file also has a public URL. This refuses the usual
 * ways a script gets in. It's a deny-list, not a full sanitiser. Embedded raster
 * images (data:image/...) are allowed, because real logos use them.
 */
export function isSafeSvg(text: string): boolean {
  if (!/<svg[\s>]/i.test(text)) return false;
  const unsafe =
    /<\s*\/?\s*(script|foreignObject|iframe|embed|object)\b|<!ENTITY|\son[a-z]+\s*=|(href|src)\s*=\s*["']?\s*(javascript:|data:text\/html)/i;
  return !unsafe.test(text);
}

/**
 * Does the file's content match the type it claims? The type came from the
 * browser (it's based on the file name), so check the bytes as well.
 */
export function logoBytesMatchType(bytes: Uint8Array, type: string): boolean {
  if (type === "image/png") return startsWith(bytes, PNG_SIGNATURE);
  if (type === "image/jpeg") return startsWith(bytes, JPEG_SIGNATURE);
  if (type === "image/svg+xml") return isSafeSvg(new TextDecoder().decode(bytes));
  return false;
}

export async function logoContentMatches(file: File): Promise<boolean> {
  return logoBytesMatchType(new Uint8Array(await file.arrayBuffer()), file.type);
}

function isLogoType(value: string): value is LogoType {
  return (LOGO_TYPES as readonly string[]).includes(value);
}

const LOGO_EXTENSIONS: Record<LogoType, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/svg+xml": "svg",
};

/**
 * Where a logo is stored: "<owner id>/<random id>.<ext>". The owner's folder is
 * what the storage policies check. A new random name for each upload means a
 * replaced logo never comes back under its old URL. Returns null for a type we
 * don't accept.
 */
export function logoStoragePath(ownerId: string, type: string, fileId: string): string | null {
  if (!isLogoType(type)) return null;
  return `${ownerId}/${fileId}.${LOGO_EXTENSIONS[type]}`;
}

export type LogoPlan = {
  /** What organisations.logo_path should hold once the save succeeds. */
  nextPath: string | null;
  /** The new file to upload, if any. */
  uploadPath: string | null;
  /** The file it replaces or removes, to delete once the row no longer points at it. */
  removePath: string | null;
};

/**
 * What a branding save does with the logo. The current logo stays unless the
 * person chose a new file or asked to remove it.
 */
export function planLogoChange(current: string | null, logo: LogoUpload, uploadPath: string | null): LogoPlan {
  if (logo.file && uploadPath) return { nextPath: uploadPath, uploadPath, removePath: current };
  if (logo.remove) return { nextPath: null, uploadPath: null, removePath: current };
  return { nextPath: current, uploadPath: null, removePath: null };
}
