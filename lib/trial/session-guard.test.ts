import assert from "node:assert/strict";
import { describe, it } from "node:test";

const registerHooks = Reflect.get(await import("node:module"), "registerHooks");
if (typeof registerHooks !== "function") throw new Error("Node module hooks are required for this test");

const mocks: Record<string, string> = {
  "server-only": "",
  "next/server": "export async function connection() {}",
  "next/navigation": "export function redirect(path) { throw new Error('REDIRECT:' + path); }",
  "next/cache": "export function revalidatePath() {}",
  "@/lib/supabase/server": "export async function createClient() { return globalThis.__trialTestClient; }",
  "@/lib/events/data": "export async function saveEvent() { globalThis.__trialTestWrites++; return 'event-id'; }",
};

const hooks = registerHooks({
  resolve(specifier: string, context: { parentURL?: string }, nextResolve: (specifier: string, context: object) => unknown) {
    if (specifier in mocks) {
      return { url: `data:text/javascript,${encodeURIComponent(mocks[specifier])}`, shortCircuit: true };
    }
    if (specifier.startsWith("@/")) {
      return { url: new URL(`../../${specifier.slice(2)}.ts`, import.meta.url).href, shortCircuit: true };
    }
    if (specifier.startsWith("./") && !/\.[^/]+$/.test(specifier) && context.parentURL?.startsWith("file:")) {
      return { url: new URL(`${specifier}.ts`, context.parentURL).href, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});

const { submitEvent } = await import("../../app/(workspace)/events/actions.ts");

function session(status: "active" | "expired" | "regular" | "error", onboarded = true) {
  Object.assign(globalThis, {
    __trialTestWrites: 0,
    __trialTestClient: {
      auth: { getClaims: async () => ({ data: { claims: { sub: "owner-1", app_metadata: { trial: true } } } }) },
      rpc: async () => status === "error"
        ? { data: null, error: { message: "unavailable" } }
        : { data: status, error: null },
      from: (table: string) => ({
        select: () => ({ eq: () => ({ maybeSingle: async () => ({
          // Trial accounts are seeded with finished onboarding (lib/trial/sample-data.ts).
          data: table !== "organisations"
            ? { full_name: "Organizer", role: "manager", role_chosen: true }
            : onboarded
              ? { branding_saved_at: "2026-01-01T00:00:00Z", event_settings_completed_at: "2026-01-01T00:00:00Z" }
              : null,
          error: null,
        }) }) }),
      }),
    },
  });
}

function validForm(): FormData {
  const form = new FormData();
  for (const [name, value] of Object.entries({ name: "Event", date: "2027-01-01", time: "12:00", location: "Here", category: "other" })) {
    form.set(name, value);
  }
  return form;
}

describe("protected event action", () => {
  it("rejects a retained expired session before attempting a write", async () => {
    session("expired");
    await assert.rejects(submitEvent(null, {}, validForm()), /REDIRECT:\/sign-in\?trial_expired=1/);
    assert.equal(Reflect.get(globalThis, "__trialTestWrites"), 0);
  });

  it("does not write when the expiration check fails", async () => {
    session("error");
    await assert.rejects(submitEvent(null, {}, validForm()), /Could not check trial access/);
    assert.equal(Reflect.get(globalThis, "__trialTestWrites"), 0);
  });

  it("sends an organizer who left onboarding back to it before creating an event", async () => {
    session("regular", false);
    await assert.rejects(submitEvent(null, {}, validForm()), /REDIRECT:\/onboarding\/organisation\?required=event/);
    assert.equal(Reflect.get(globalThis, "__trialTestWrites"), 0);
  });

  it("still lets an unfinished organizer edit an existing event", async () => {
    session("regular", false);
    await assert.rejects(submitEvent("event-id", {}, validForm()), /REDIRECT:\/events\/event-id\?saved=updated/);
    assert.equal(Reflect.get(globalThis, "__trialTestWrites"), 1);
  });

  for (const status of ["active", "regular"] as const) {
    it(`allows a ${status} session to save`, async () => {
      session(status);
      await assert.rejects(submitEvent(null, {}, validForm()), /REDIRECT:\/events\/event-id\?saved=created/);
      assert.equal(Reflect.get(globalThis, "__trialTestWrites"), 1);
    });
  }
});

process.on("exit", () => hooks.deregister());
