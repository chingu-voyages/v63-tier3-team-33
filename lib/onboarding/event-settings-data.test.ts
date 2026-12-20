import { createClient } from "@supabase/supabase-js";
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  readEventSettings,
  readOnboardingProgress,
  writeEventSettings,
} from "./event-settings-data.ts";
import { DEFAULT_EVENT_SETTINGS, type EventSettingsInput } from "./event-settings-rules.ts";
import { nextOnboardingPath } from "./rules.ts";

type Row = {
  id: string;
  branding_saved_at: string | null;
  event_settings: unknown;
  event_settings_completed_at: string | null;
};

function database() {
  const rows = new Map<string, Row>();
  let fail = false;
  const fetcher: typeof fetch = async (input, init) => {
    const request = new Request(input, init);
    if (fail) return Response.json({ message: "database unavailable" }, { status: 500 });
    const owner = new URL(request.url).searchParams.get("owner_id")?.replace(/^eq\./, "");
    const row = owner ? rows.get(owner) : undefined;
    if (request.method === "PATCH") {
      if (!row || !row.branding_saved_at) return Response.json([]);
      Object.assign(row, await request.json());
      return Response.json([{ id: row.id }]);
    }
    return Response.json(row ? [row] : []);
  };
  const client = createClient("http://supabase.test", "test-key", {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
    global: { fetch: fetcher },
  });
  return { rows, client, fail: () => { fail = true; } };
}

const settings: EventSettingsInput = {
  ...DEFAULT_EVENT_SETTINGS,
  categories: ["workshop", "webinar"],
  currency: "GBP",
  defaultTicketPrice: "19.50",
  timezone: "Europe/London",
  emailNotifications: false,
  eventReminders: false,
  qrCheckIn: false,
  trackSources: false,
  registration: "invite_only",
};

describe("event settings persistence", () => {
  it("reads each unfinished onboarding step without skipping it", async () => {
    const db = database();
    assert.equal(nextOnboardingPath(await readOnboardingProgress(db.client, "owner-1")), "/onboarding/organisation");
    db.rows.set("owner-1", { id: "org-1", branding_saved_at: null, event_settings: null, event_settings_completed_at: null });
    assert.equal(nextOnboardingPath(await readOnboardingProgress(db.client, "owner-1")), "/onboarding/brand");
    const row = db.rows.get("owner-1");
    assert.ok(row);
    row.branding_saved_at = "2026-01-01";
    assert.equal(nextOnboardingPath(await readOnboardingProgress(db.client, "owner-1")), "/onboarding/event-settings");
    row.event_settings_completed_at = "2026-01-01";
    assert.equal(nextOnboardingPath(await readOnboardingProgress(db.client, "owner-1")), "/dashboard");
    assert.equal(await readEventSettings(db.client, "owner-1"), null);
  });

  it("saves, retrieves, and updates the same owner's settings without changing another owner", async () => {
    const db = database();
    db.rows.set("owner-1", { id: "org-1", branding_saved_at: "2026-01-01", event_settings: null, event_settings_completed_at: null });
    db.rows.set("owner-2", { id: "org-2", branding_saved_at: "2026-01-01", event_settings: null, event_settings_completed_at: null });
    assert.equal(await readEventSettings(db.client, "owner-1"), null);
    assert.deepEqual(await writeEventSettings(db.client, "owner-1", settings), { ok: true });
    assert.deepEqual(await readEventSettings(db.client, "owner-1"), settings);
    assert.equal(nextOnboardingPath(await readOnboardingProgress(db.client, "owner-1")), "/dashboard");
    const updated = { ...settings, currency: "USD", defaultTicketPrice: "42.00", smsNotifications: true };
    assert.deepEqual(await writeEventSettings(db.client, "owner-1", updated), { ok: true });
    assert.deepEqual(await readEventSettings(db.client, "owner-1"), updated);
    assert.equal(await readEventSettings(db.client, "owner-2"), null);
    assert.equal(db.rows.size, 2);
  });

  it("does not claim success when no matching completed-brand organisation is updated", async () => {
    const db = database();
    db.rows.set("owner-1", { id: "org-1", branding_saved_at: null, event_settings: null, event_settings_completed_at: null });
    assert.deepEqual(await writeEventSettings(db.client, "missing", settings), { ok: false });
    assert.deepEqual(await writeEventSettings(db.client, "owner-1", settings), { ok: false });
  });

  it("surfaces read failures and reports unsuccessful writes", async () => {
    const db = database();
    db.fail();
    await assert.rejects(readEventSettings(db.client, "owner-1"), /Could not load event settings/);
    await assert.rejects(readOnboardingProgress(db.client, "owner-1"), /Could not read onboarding progress/);
    assert.deepEqual(await writeEventSettings(db.client, "owner-1", settings), { ok: false });
  });

  it("rejects malformed stored settings instead of treating them as missing", async () => {
    const db = database();
    db.rows.set("owner-1", { id: "org-1", branding_saved_at: "2026-01-01", event_settings: { currency: 123 }, event_settings_completed_at: "2026-01-01" });
    await assert.rejects(readEventSettings(db.client, "owner-1"), /Invalid saved event settings/);
  });
});
