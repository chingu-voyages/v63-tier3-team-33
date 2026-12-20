import "server-only";
import type { EventRecord } from "@/lib/events/data";
import { DEFAULT_BRANDING, LOGO_BUCKET } from "@/lib/onboarding/branding-rules";
import { getBranding } from "@/lib/onboarding/data";
import { createClient } from "@/lib/supabase/server";
import type { QrBrand } from "./data";

export async function eventQrBrand(ownerId: string, event: EventRecord): Promise<QrBrand> {
  const organisation = await getBranding(ownerId);
  const supabase = await createClient();
  return {
    primaryColor: event.qr_primary_color ?? organisation?.primaryColor ?? DEFAULT_BRANDING.primaryColor,
    secondaryColor: event.qr_secondary_color ?? organisation?.secondaryColor ?? DEFAULT_BRANDING.secondaryColor,
    logoUrl: event.qr_logo_path
      ? supabase.storage.from(LOGO_BUCKET).getPublicUrl(event.qr_logo_path).data.publicUrl
      : organisation?.logoUrl ?? null,
  };
}
