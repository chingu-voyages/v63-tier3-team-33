"use client";

import { useSyncExternalStore } from "react";
import { BrandedQr } from "@/app/_components/branded-qr";
import { isPhone } from "@/lib/qr/rules";
import type { QrBrand } from "@/lib/qr/data";
import { TicketScanner } from "./ticket-scanner";

const subscribe = () => () => {};
const browserAgent = () => navigator.userAgent;
const serverAgent = () => "";

export function ScannerEntry({ eventId, brand }: { eventId: string; brand: QrBrand }) {
  const agent = useSyncExternalStore(subscribe, browserAgent, serverAgent);
  if (!agent) return <p role="status">Preparing scanner...</p>;
  if (isPhone(agent)) return <TicketScanner eventId={eventId} />;
  const url = window.location.origin + window.location.pathname;
  return <div className="space-y-4">
    <p>Scan this code with your phone to open the scanner. Sign in as this event&apos;s organizer when prompted.</p>
    {(window.location.protocol !== "https:" || ["localhost", "127.0.0.1", "::1"].includes(window.location.hostname)) &&
      <p className="text-sm text-amber-800">Your phone needs a reachable HTTPS address; localhost links point to the phone itself.</p>}
    <BrandedQr data={url} brand={brand} />
  </div>;
}
