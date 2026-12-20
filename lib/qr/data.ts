import "server-only";
import { createClient } from "@/lib/supabase/server";
import { DEFAULT_BRANDING, LOGO_BUCKET } from "@/lib/onboarding/branding-rules";

type TicketRow = {
  registration_id: string;
  event_id: string;
  attendee_name: string;
  qr_token: string;
  event_name: string;
  event_date: string;
  event_time: string;
  location: string;
  checked_in_at: string | null;
  primary_color: string | null;
  secondary_color: string | null;
  logo_path: string | null;
};

export type QrBrand = { primaryColor: string; secondaryColor: string; logoUrl: string | null };
export type GuestTicket = TicketRow & { brand: QrBrand };

function isTicketRow(value: unknown): value is TicketRow {
  if (!value || typeof value !== "object") return false;
  const row = value as Record<string, unknown>;
  return ["registration_id", "event_id", "attendee_name", "qr_token", "event_name", "event_date", "event_time", "location"]
    .every((key) => typeof row[key] === "string")
    && ["checked_in_at", "primary_color", "secondary_color", "logo_path"]
      .every((key) => row[key] === null || typeof row[key] === "string");
}

export async function listGuestTickets(): Promise<GuestTicket[]> {
  const supabase = await createClient();
  const tickets: TicketRow[] = [];
  while (true) {
    const { data, error } = await supabase.rpc("my_attendee_tickets").range(tickets.length, tickets.length + 999);
    if (error) throw new Error(`Could not load your tickets: ${error.message}`);
    const rows: unknown = data;
    if (!Array.isArray(rows) || !rows.every(isTicketRow)) throw new Error("Received invalid ticket data.");
    tickets.push(...rows);
    if (rows.length < 1000) break;
  }
  return tickets.map((ticket) => ({
    ...ticket,
    brand: {
      primaryColor: ticket.primary_color ?? DEFAULT_BRANDING.primaryColor,
      secondaryColor: ticket.secondary_color ?? DEFAULT_BRANDING.secondaryColor,
      logoUrl: ticket.logo_path ? supabase.storage.from(LOGO_BUCKET).getPublicUrl(ticket.logo_path).data.publicUrl : null,
    },
  }));
}
