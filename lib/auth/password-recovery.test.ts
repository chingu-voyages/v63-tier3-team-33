import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { it } from "node:test";
import { promisify } from "node:util";

const registerHooks = Reflect.get(await import("node:module"), "registerHooks");
if (typeof registerHooks !== "function") throw new Error("Node module hooks are required for this test");

const mocks: Record<string, string> = {
  "server-only": "",
  "next/navigation": "export function redirect(path) { throw new Error('REDIRECT:' + path); }",
  "@/lib/supabase/server": "export async function createClient() { return globalThis.__recoveryClient; }",
  "@/lib/supabase/admin": "export function createAdminClient() { return globalThis.__recoveryAdmin; }",
  "@/lib/auth/session": "export async function requireTrialAccess() { return 'regular'; } export function landingPathFor() { return '/dashboard'; }",
  "@/lib/auth/pending-verification": `
    export async function getPendingVerification(purpose = 'signup') {
      return globalThis.__recoveryPending?.purpose === purpose ? globalThis.__recoveryPending : null;
    }
    export async function clearPendingVerification() {}
    export async function setPendingVerification(email, purpose = 'signup') {
      globalThis.__recoveryPending = { email, purpose, sentAt: Date.now() };
    }
  `,
};
const hooks = registerHooks({
  resolve(specifier: string, context: object, nextResolve: (specifier: string, context: object) => unknown) {
    if (specifier in mocks) {
      return { url: `data:text/javascript,${encodeURIComponent(mocks[specifier])}`, shortCircuit: true };
    }
    if (specifier.startsWith("@/")) {
      return { url: new URL(`../../${specifier.slice(2)}.ts`, import.meta.url).href, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});

const { requestPasswordReset, resetPassword, verifyResetCode } = await import("../../app/(auth)/password-actions.ts");
const { verifyEmail } = await import("../../app/(auth)/actions.ts");
const userId = "a0000000-0000-4000-8000-000000000001";
const otherUserId = "a0000000-0000-4000-8000-000000000002";
const sessionId = "b0000000-0000-4000-8000-000000000001";
const otherSessionId = "b0000000-0000-4000-8000-000000000002";

function fixture() {
  let claims: { sub: string; session_id: string; amr?: { method: string; timestamp: number }[] } | null = {
    sub: userId, session_id: sessionId, amr: [{ method: "otp", timestamp: Math.floor(Date.now() / 1000) }],
  };
  let grant: { user: string; session: string; expires: number } | null = null;
  let now = 0;
  let updates = 0;
  let signOuts = 0;
  let verificationType = "";
  let verificationError = false;
  let grantError = false;
  let consumeError = false;
  let updateError = false;
  let signOutError = false;
  Object.assign(globalThis, {
    __recoveryPending: { email: "fixture@example.invalid", sentAt: Date.now(), purpose: "recovery" },
    __recoveryClient: { auth: {
      getClaims: async () => ({ data: claims ? { claims } : null, error: null }),
      verifyOtp: async (input: { type: string }) => {
        verificationType = input.type;
        if (verificationError) return { data: { user: null, session: null }, error: { code: "otp_expired" } };
        const user = { id: userId };
        return { data: { user, session: { access_token: "fixture-token", user } }, error: null };
      },
      resetPasswordForEmail: async () => ({ error: null }),
      updateUser: async () => {
        updates++;
        return { error: updateError ? { code: "weak_password" } : null };
      },
      signOut: async () => { signOuts++; return { error: signOutError ? { message: "unavailable" } : null }; },
    } },
    __recoveryAdmin: {
      rpc: async (name: string, args: { p_user_id: string; p_session_id: string }) => {
        if (grantError || (consumeError && name === "consume_password_recovery_grant")) {
          return { data: null, error: { message: "unavailable" } };
        }
        if (name === "issue_password_recovery_grant") {
          grant = { user: args.p_user_id, session: args.p_session_id, expires: now + 15 * 60 };
          return { data: true, error: null };
        }
        const valid = grant !== null && grant.user === args.p_user_id && grant.session === args.p_session_id && grant.expires > now;
        if (name === "consume_password_recovery_grant" && valid) grant = null;
        return { data: valid, error: null };
      },
    },
  });
  return {
    setClaims: (value: typeof claims) => { claims = value; },
    advance: (seconds: number) => { now += seconds; },
    failVerification: () => { verificationError = true; },
    failGrants: () => { grantError = true; },
    failConsume: () => { consumeError = true; },
    failUpdate: () => { updateError = true; },
    failSignOut: () => { signOutError = true; },
    updates: () => updates,
    signOuts: () => signOuts,
    verificationType: () => verificationType,
  };
}

function passwordForm(password = "new-password", confirmation = password): FormData {
  const form = new FormData();
  form.set("password", password);
  form.set("confirmPassword", confirmation);
  return form;
}

async function verifyRecovery() {
  const form = new FormData();
  form.set("code", "123456");
  await assert.rejects(verifyResetCode({}, form), /REDIRECT:\/reset-password/);
}

it("keeps password reset requests neutral for any valid email", async () => {
  fixture();
  for (const email of ["account@example.invalid", "unknown@example.invalid"]) {
    const form = new FormData();
    form.set("email", email);
    await assert.rejects(requestPasswordReset({}, form), /REDIRECT:\/forgot-password\/verify/);
  }
});

it("does not accept a recent signup OTP as recovery authorization", async () => {
  const service = fixture();
  Object.assign(globalThis, {
    __recoveryPending: { email: "fixture@example.invalid", sentAt: Date.now(), purpose: "signup" },
  });
  const form = new FormData();
  form.set("code", "123456");
  await assert.rejects(verifyEmail({}, form), /REDIRECT:\/dashboard\?verified=1/);
  assert.equal(service.verificationType(), "email");
  assert.ok((await resetPassword({}, passwordForm())).error);
  assert.equal(service.updates(), 0);
});

it("verifies recovery before permitting a single password update", async () => {
  const service = fixture();
  await verifyRecovery();
  assert.equal(service.verificationType(), "recovery");
  await assert.rejects(resetPassword({}, passwordForm()), /REDIRECT:\/sign-in\?reset=1/);
  assert.equal(service.updates(), 1);
  assert.equal(service.signOuts(), 1);
  assert.ok((await resetPassword({}, passwordForm())).error);
  assert.equal(service.updates(), 1);
});

it("rejects expired recovery authorization", async () => {
  const service = fixture();
  await verifyRecovery();
  service.advance(15 * 60);
  assert.ok((await resetPassword({}, passwordForm())).error);
  assert.equal(service.updates(), 0);
});

it("rejects authorization for a different user or session", async () => {
  const service = fixture();
  await verifyRecovery();
  service.setClaims({ sub: otherUserId, session_id: sessionId });
  assert.ok((await resetPassword({}, passwordForm())).error);
  service.setClaims({ sub: userId, session_id: otherSessionId });
  assert.ok((await resetPassword({}, passwordForm())).error);
  assert.equal(service.updates(), 0);
});

it("requires a valid session and successful recovery verification", async () => {
  const service = fixture();
  service.failVerification();
  const form = new FormData();
  form.set("code", "123456");
  assert.ok((await verifyResetCode({}, form)).error);
  assert.ok((await resetPassword({}, passwordForm())).error);
  service.setClaims(null);
  assert.ok((await resetPassword({}, passwordForm())).error);
  assert.equal(service.updates(), 0);
});

it("does not grant recovery when verified identity and session disagree", async () => {
  const service = fixture();
  service.setClaims({ sub: otherUserId, session_id: sessionId });
  const form = new FormData();
  form.set("code", "123456");
  assert.ok((await verifyResetCode({}, form)).error);
  service.setClaims({ sub: userId, session_id: sessionId });
  assert.ok((await resetPassword({}, passwordForm())).error);
  assert.equal(service.updates(), 0);
  assert.equal(service.signOuts(), 1);
});

it("keeps the grant when password validation fails", async () => {
  const service = fixture();
  await verifyRecovery();
  assert.ok((await resetPassword({}, passwordForm("short"))).errors?.password);
  assert.ok((await resetPassword({}, passwordForm("new-password", "different"))).errors?.confirmPassword);
  await assert.rejects(resetPassword({}, passwordForm()), /REDIRECT:\/sign-in\?reset=1/);
  assert.equal(service.updates(), 1);
});

it("fails closed when the recovery grant service is unavailable", async () => {
  const service = fixture();
  service.failGrants();
  const form = new FormData();
  form.set("code", "123456");
  assert.ok((await verifyResetCode({}, form)).error);
  assert.equal(service.signOuts(), 1);
  assert.ok((await resetPassword({}, passwordForm())).error);
  assert.equal(service.updates(), 0);
});

it("requires a new recovery after an unsuccessful password update", async () => {
  const service = fixture();
  await verifyRecovery();
  service.failUpdate();
  assert.ok((await resetPassword({}, passwordForm())).error);
  assert.ok((await resetPassword({}, passwordForm())).error);
  assert.equal(service.updates(), 1);
});

it("does not update the password if consuming a grant fails", async () => {
  const service = fixture();
  await verifyRecovery();
  service.failConsume();
  assert.ok((await resetPassword({}, passwordForm())).error);
  assert.equal(service.updates(), 0);
});

it("reports sign-out failure after updating the password", async () => {
  const service = fixture();
  await verifyRecovery();
  service.failSignOut();
  assert.match((await resetPassword({}, passwordForm())).error ?? "", /password was updated/i);
  assert.equal(service.updates(), 1);
  assert.ok((await resetPassword({}, passwordForm())).error);
});

it("allows at most one concurrent password update", async () => {
  const service = fixture();
  await verifyRecovery();
  const results = await Promise.allSettled([
    resetPassword({}, passwordForm()),
    resetPassword({}, passwordForm()),
  ]);
  assert.equal(results.filter((result) => result.status === "rejected").length, 1);
  assert.equal(service.updates(), 1);
});

it("atomically consumes a database grant across concurrent requests", {
  skip: process.env.RECOVERY_DB_TEST !== "1",
}, async () => {
  assert.equal(process.env.PGHOST, "127.0.0.1", "use a local disposable database");
  assert.equal(process.env.PGDATABASE, "password_recovery_test", "use a disposable password_recovery_test database");
  const sql = async (statement: string) => {
    const { stdout } = await promisify(execFile)("psql", ["-X", "-v", "ON_ERROR_STOP=1", "-qAt", "-c", statement]);
    return stdout.trim();
  };
  const id = crypto.randomUUID();
  const session = crypto.randomUUID();
  try {
    await sql(`insert into auth.users (id, raw_user_meta_data, raw_app_meta_data)
      values ('${id}', '{"role":"manager","full_name":"Fixture"}', '{}');
      insert into auth.sessions (id, user_id) values ('${session}', '${id}');
      select public.issue_password_recovery_grant('${id}', '${session}');`);
    const results = await Promise.all([
      sql(`select public.consume_password_recovery_grant('${id}', '${session}');`),
      sql(`select public.consume_password_recovery_grant('${id}', '${session}');`),
    ]);
    assert.deepEqual(results.sort(), ["f", "t"]);
  } finally {
    await sql(`delete from auth.users where id = '${id}';`);
  }
});

process.on("exit", () => hooks.deregister());
