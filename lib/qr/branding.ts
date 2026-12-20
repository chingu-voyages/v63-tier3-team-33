import { isValidHex, normaliseHex } from "../onboarding/branding-rules.ts";

export type EventQrColors = { primary: string | null; secondary: string | null };

export function readEventQrColors(form: FormData): { colors: EventQrColors; error?: string } {
  if (form.get("useOrganisationColors") === "on") return { colors: { primary: null, secondary: null } };
  const primary = normaliseHex(String(form.get("primaryColor") ?? ""));
  const secondary = normaliseHex(String(form.get("secondaryColor") ?? ""));
  if (!isValidHex(primary) || !isValidHex(secondary)) {
    return { colors: { primary, secondary }, error: "Enter valid primary and secondary colors." };
  }
  return { colors: { primary, secondary } };
}
