"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { FormAlert } from "@/app/(auth)/_components/form";
import { Label, controlClass } from "@/app/onboarding/_components/form-controls";
import type { QrBrand } from "@/lib/qr/data";
import { saveEventBranding, type EventBrandingState } from "./actions";
import { localizeSpelling, type Spelling } from "@/lib/locale/rules";

export function EventBrandingForm({ eventId, brand, hasColors, hasLogo, spelling }: {
  eventId: string; brand: QrBrand; hasColors: boolean; hasLogo: boolean; spelling: Spelling;
}) {
  const [inherit, setInherit] = useState(!hasColors);
  const [state, action, pending] = useActionState<EventBrandingState, FormData>(saveEventBranding.bind(null, eventId), {});
  const t = (text: string) => localizeSpelling(text, spelling);
  return <form action={action} className="space-y-5 rounded-2xl border border-line-strong bg-white p-6">
    <FormAlert>{state.message && t(state.message)}</FormAlert>
    <p className="text-sm text-slate-600">{t("These settings apply to this event's ticket and scanner QR codes. Without an event logo, the organisation logo is used.")}</p>
    {brand.logoUrl && <div>
      <p className="mb-2 text-sm font-semibold">Current logo {hasLogo ? "(event)" : t("(organisation)")}</p>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={brand.logoUrl} alt="Current QR logo" className="h-24 max-w-48 object-contain" />
    </div>}
    <div>
      <Label htmlFor="event-qr-logo">Event logo</Label>
      <input id="event-qr-logo" name="logo" type="file" accept="image/png,image/jpeg,image/svg+xml" className={`${controlClass} p-3`} />
      <p className="mt-1 text-xs text-slate-500">PNG, JPEG or SVG; up to 2 MB.</p>
    </div>
    {hasLogo && <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="removeLogo" value="1" /> {t("Remove the event logo and use the organisation logo")}</label>}
    <label className="flex items-center gap-2 text-sm">
      <input type="checkbox" name="useOrganisationColors" checked={inherit} onChange={(event) => setInherit(event.target.checked)} />
      {t("Use organisation colors")}
    </label>
    <div className="grid gap-4 sm:grid-cols-2">
      <div><Label htmlFor="event-primary">Event primary color</Label><input id="event-primary" name="primaryColor" type="color" defaultValue={brand.primaryColor} disabled={inherit} className="h-11 w-full rounded-lg border border-slate-300 disabled:opacity-50" /></div>
      <div><Label htmlFor="event-secondary">Event secondary color</Label><input id="event-secondary" name="secondaryColor" type="color" defaultValue={brand.secondaryColor} disabled={inherit} className="h-11 w-full rounded-lg border border-slate-300 disabled:opacity-50" /></div>
    </div>
    <div className="flex flex-wrap justify-end gap-3">
      <Link href={`/events/${eventId}`} className="rounded-xl border border-line-strong px-4 py-2 text-sm font-semibold">Cancel</Link>
      <button disabled={pending} className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-60">{pending ? "Saving..." : "Save QR branding"}</button>
    </div>
  </form>;
}
