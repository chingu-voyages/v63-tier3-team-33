"use client";

import { useState, useSyncExternalStore, useTransition } from "react";
import { BrandedQr } from "@/app/_components/branded-qr";
import type { QrBrand } from "@/lib/qr/data";
import { regenerateInvite } from "./actions";

const subscribe = () => () => {};
const browserOrigin = () => window.location.origin;
const serverOrigin = () => "";
const buttonClass = "rounded-xl border border-brand-200 bg-white px-4 py-2 text-sm font-bold text-brand-700 hover:bg-brand-50 disabled:opacity-60";
const CONFIRM = "Regenerate the invite QR code? Every QR code you already shared will stop working.";

export function InvitePanel({ eventId, path, brand }: { eventId: string; path: string; brand: QrBrand }) {
  const origin = useSyncExternalStore(subscribe, browserOrigin, serverOrigin);
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState("");
  const [copied, setCopied] = useState(false);
  if (!origin) return <p role="status">Preparing invite...</p>;
  const url = origin + path;

  const copy = () => navigator.clipboard.writeText(url).then(() => setCopied(true), () => setCopied(false));
  const regenerate = () => {
    if (!window.confirm(CONFIRM)) return;
    startTransition(async () => {
      const ok = await regenerateInvite(eventId).catch(() => false);
      setCopied(false);
      setMessage(ok ? "New invite QR code created. Earlier codes no longer work." : "We couldn't regenerate the invite. Please try again.");
    });
  };

  return (
    <div className="space-y-4">
      <BrandedQr data={url} brand={brand} caption="SCAN TO JOIN" label="Event invite QR code" printable />
      <p className="text-sm break-all text-slate-600">{url}</p>
      <div className="no-print flex flex-wrap gap-3">
        <button type="button" className={buttonClass} onClick={() => void copy()}>{copied ? "Link copied" : "Copy invite link"}</button>
        <button type="button" disabled={pending} className={buttonClass} onClick={regenerate}>{pending ? "Regenerating..." : "Regenerate QR code"}</button>
      </div>
      {message && <p role="status" className="text-sm text-slate-700">{message}</p>}
    </div>
  );
}
