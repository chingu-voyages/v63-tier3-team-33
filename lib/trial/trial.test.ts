import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { buildTrialSeed } from "./sample-data.ts";
import { TRIAL_HOURS, isExpired, isTrialClaims, trialEmail } from "./rules.ts";
import { validateEvent } from "../events/rules.ts";
import { validateComparison } from "../comparison/rules.ts";
import { isAnalysisMetrics } from "../analysis/rules.ts";
import { isAnalysisReport } from "../analysis/gemini.ts";

const now = new Date("2027-02-10T15:30:00Z");
const today = now.toISOString().slice(0, 10);
let counter = 0;
const seed = buildTrialSeed("owner-1", now, () => `id-${++counter}`);

describe("trial sample data", () => {
  it("passes the same checks as data entered in the app", () => {
    for (const event of seed.events) {
      assert.deepEqual(validateEvent({
        name: event.name, date: event.event_date, time: event.event_time, location: event.location,
        description: event.description, attendance: String(event.expected_attendance), category: event.category,
        placeName: event.place_name ?? "", latitude: event.latitude?.toString() ?? "", longitude: event.longitude?.toString() ?? "",
      }), {}, event.name);
    }
    for (const row of seed.comparisons) {
      const event = seed.events.find((item) => item.id === row.event_id);
      assert.ok(event, "comparison belongs to a sample event");
      const { errors } = validateComparison({
        endedAt: row.ended_at.slice(0, 16), startOffset: row.start_offset,
        registrations: String(row.registrations), attendance: String(row.attendance),
      }, event, now);
      assert.deepEqual(errors, {}, event.name);
    }
    for (const row of seed.reports) {
      assert.ok(isAnalysisMetrics(row.metrics));
      assert.ok(isAnalysisReport(row.report));
      assert.ok(seed.events.some((event) => event.id === row.event_id && event.event_date < today));
      assert.ok(Date.parse(row.generated_at) < now.getTime());
    }
  });

  it("has past events with results and upcoming events to promote", () => {
    const past = seed.events.filter((event) => event.event_date < today);
    const upcoming = seed.events.filter((event) => event.event_date > today);
    assert.ok(past.length >= 2 && upcoming.length >= 1);
    assert.equal(seed.comparisons.length, past.length);
    assert.ok(seed.reports.length >= 1);
  });

  it("keeps age groups consistent with attendance", () => {
    for (const { metrics } of seed.reports) {
      const ages = [metrics.ageUnder18, metrics.age18to24, metrics.age25to34, metrics.age35to44, metrics.age45to54, metrics.age55plus];
      assert.equal(ages.reduce<number>((sum, value) => sum + (value ?? 0), 0), metrics.attendance);
    }
  });

  it("belongs to the trial account and skips onboarding", () => {
    assert.equal(seed.organisation.owner_id, "owner-1");
    assert.ok(seed.events.every((event) => event.owner_id === "owner-1"));
    assert.match(seed.organisation.primary_color, /^#[0-9A-F]{6}$/);
    assert.match(seed.organisation.secondary_color, /^#[0-9A-F]{6}$/);
    assert.ok(seed.organisation.branding_saved_at);
    assert.ok(seed.organisation.event_settings_completed_at);
  });

  it("contains nothing that looks like a real person's contact details", () => {
    const text = JSON.stringify(seed);
    assert.doesNotMatch(text, /@/, "no email addresses");
    assert.doesNotMatch(text, /\d{3}[-. ]\d{3}[-. ]\d{4}/, "no phone numbers");
  });
});

describe("trial rules", () => {
  it("only trusts the server-controlled app_metadata flag", () => {
    assert.equal(isTrialClaims({ app_metadata: { trial: true } }), true);
    assert.equal(isTrialClaims({ app_metadata: { trial: "true" } }), false);
    assert.equal(isTrialClaims({ app_metadata: {} }), false);
    assert.equal(isTrialClaims({ user_metadata: { trial: true } } as { app_metadata?: unknown }), false);
    assert.equal(isTrialClaims(null), false);
  });

  it(`expires trials after ${TRIAL_HOURS} hours`, () => {
    const start = "2027-02-10T00:00:00Z";
    assert.equal(isExpired(start, new Date("2027-02-10T23:59:59.999Z")), false);
    assert.equal(isExpired(start, new Date("2027-02-11T00:00:00Z")), true);
    assert.equal(isExpired("not a date", now), true);
  });

  it("uses an address that can never receive mail", () => {
    assert.match(trialEmail("abc"), /^trial-abc@trial\.invalid$/);
  });
});

describe("admin client", () => {
  it("is only used by trial management, scheduled cleanup, recovery authorization, and account administration", () => {
    const root = new URL("../../", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
    const importsAdmin = /(?:from|require\(|import\()\s*["'][^"']*supabase\/admin["']/;
    const users: string[] = [];
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        const path = join(dir, name);
        if (statSync(path).isDirectory()) walk(path);
        else if (/\.tsx?$/.test(name) && importsAdmin.test(readFileSync(path, "utf8"))) users.push(relative(root, path).replaceAll("\\", "/"));
      }
    };
    walk(join(root, "app"));
    walk(join(root, "lib"));
    assert.deepEqual(users.sort(), [
      "app/(workspace)/admin/accounts/actions.ts",
      "app/(workspace)/admin/accounts/page.tsx",
      "app/api/trials/cleanup/route.ts",
      "lib/auth/recovery.ts",
      "lib/trial/accounts.ts",
    ]);
  });
});
