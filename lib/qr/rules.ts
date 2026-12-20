import type { PresetName } from "@journey-to-code/symbology/style";

const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
const TICKET_PATTERN = new RegExp(`^ep1:(${UUID})$`, "i");
const SCANNER_PATH_PATTERN = new RegExp(`^/events/${UUID}/scan$`, "i");
export const QR_PRESETS: PresetName[] = ["classic", "corporate", "minimal-dots"];

export function qrPresetFor(data: string): PresetName {
  const seed = Array.from(data).reduce((value, char) => (value * 31 + char.charCodeAt(0)) >>> 0, 0);
  return QR_PRESETS[seed % QR_PRESETS.length];
}

export function ticketPayload(token: string): string {
  return `ep1:${token}`;
}

export function ticketToken(payload: unknown): string | null {
  return typeof payload === "string" ? TICKET_PATTERN.exec(payload)?.[1]?.toLowerCase() ?? null : null;
}

export function scannerReturnPath(path: unknown): string {
  return typeof path === "string" && SCANNER_PATH_PATTERN.test(path) ? path : "";
}

export function isPhone(userAgent: string): boolean {
  return /iPhone|iPod|Android.*Mobile/i.test(userAgent);
}
