import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { it } from "node:test";
import { promisify } from "node:util";

const registerHooks = Reflect.get(await import("node:module"), "registerHooks");
if (typeof registerHooks !== "function") throw new Error("Node module hooks are required for this test");

const mocks: Record<string, string> = {
  "server-only": "",
  "@/lib/supabase/admin": "export function createAdminClient() { return globalThis.__trialAdmin; }",
  "@/lib/supabase/server": "export async function createClient() { return globalThis.__trialClient; }",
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
const { startTrial, resetTrial } = await import("./accounts.ts");
const execute = promisify(execFile);
const databaseTest = process.env.TRIAL_CAPACITY_TEST === "1";

async function sql(statement: string): Promise<string> {
  const { stdout } = await execute("psql", ["-X", "-v", "ON_ERROR_STOP=1", "-qAt", "-c", statement]);
  return stdout.trim();
}

it("keeps the limit during concurrent creation and cleanup", { skip: !databaseTest }, async () => {
  assert.equal(process.env.PGDATABASE, "trial_capacity_test", "use a disposable trial_capacity_test database");
  assert.equal(process.env.PGHOST, "127.0.0.1", "use a local disposable database");
  const prefix = "c1000000-0000-4000-8000-";
  const id = (number: number) => `${prefix}${String(number).padStart(12, "0")}`;
  const deleteFixtures = `delete from auth.users where id::text like '${prefix}%';`;
  await sql(`${deleteFixtures}
    insert into auth.users (id, created_at, raw_user_meta_data, raw_app_meta_data)
    select ('${prefix}' || lpad(n::text, 12, '0'))::uuid, now(),
      '{"role":"manager","full_name":"Fixture"}', '{"trial":true}'
    from generate_series(1, 49) n;
    insert into auth.users (id, created_at, raw_user_meta_data, raw_app_meta_data)
    values ('${id(99)}', now() - interval '25 hours',
      '{"role":"manager","full_name":"Fixture"}', '{"trial":true}');`);
  let created = 0;
  let attempted = 0;
  let lists = 0;
  let release: () => void = () => {};
  const bothListed = new Promise<void>((resolve) => { release = resolve; });
  const users = Array.from({ length: 49 }, (_, i) => ({
    id: `existing-${i}`, created_at: new Date().toISOString(), app_metadata: { trial: true },
  }));
  users.push({ id: id(99), created_at: "2000-01-01T00:00:00Z", app_metadata: { trial: true } });
  Object.assign(globalThis, {
    __trialAdmin: {
      auth: { admin: {
        listUsers: async () => {
          if (++lists === 2) release();
          await bothListed;
          return { data: { users }, error: null };
        },
        createUser: async () => {
          const userId = id(50 + attempted++);
          try {
            await sql(`insert into auth.users (id, created_at, raw_user_meta_data, raw_app_meta_data)
              values ('${userId}', now(), '{"role":"manager","full_name":"Fixture"}', '{"trial":true}');`);
            created++;
            return { data: { user: { id: userId } }, error: null };
          } catch {
            return { data: { user: null }, error: { message: "Auth rejected trial creation" } };
          }
        },
        generateLink: async () => ({ data: { properties: { hashed_token: "test-token" } }, error: null }),
        getUserById: async (userId: string) => {
          const exists = await sql(`select count(*) from auth.users where id = '${userId}'`);
          return exists === "1"
            ? { data: { user: { created_at: "2000-01-01T00:00:00Z", app_metadata: { trial: true } } }, error: null }
            : { data: { user: null }, error: { status: 404, message: "not found" } };
        },
        deleteUser: async (userId: string) => {
          await sql(`delete from auth.users where id = '${userId}'`);
          return { error: null };
        },
      } },
      storage: { from: () => ({ list: async () => ({ data: [], error: null }) }) },
    },
    __trialClient: {
      auth: { verifyOtp: async () => ({ error: null }) },
      from: () => ({ insert: async () => ({ error: null }) }),
    },
  });
  try {
    const results = await Promise.all([startTrial(), startTrial()]);
    assert.equal(created, 1, "only one additional trial may be created");
    assert.equal(results.filter((result) => result.ok).length, 1);
    assert.equal(await sql("select count(*) from auth.users where raw_app_meta_data -> 'trial' = 'true'::jsonb and created_at > now() - interval '24 hours'"), "50");
  } finally {
    await sql(deleteFixtures);
  }
});

it("cleans up a created account when initialization throws", async () => {
  const deleted: string[] = [];
  const user = { id: "created", app_metadata: { trial: true } };
  Object.assign(globalThis, {
    __trialAdmin: {
      auth: { admin: {
        listUsers: async () => ({ data: { users: [] }, error: null }),
        createUser: async () => ({ data: { user }, error: null }),
        generateLink: async () => { throw new Error("link failure"); },
        getUserById: async () => ({ data: { user }, error: null }),
        deleteUser: async (id: string) => { deleted.push(id); return { error: null }; },
      } },
      storage: { from: () => ({ list: async () => ({ data: [], error: null }) }) },
    },
  });
  assert.deepEqual(await startTrial(), { ok: false, reason: "unavailable" });
  assert.deepEqual(deleted, ["created"]);
});

it("cleans up an account returned with a creation error", async () => {
  const deleted: string[] = [];
  const user = { id: "partial", app_metadata: { trial: true } };
  Object.assign(globalThis, {
    __trialAdmin: {
      auth: { admin: {
        listUsers: async () => ({ data: { users: [] }, error: null }),
        createUser: async () => ({ data: { user }, error: { message: "partial creation" } }),
        getUserById: async () => ({ data: { user }, error: null }),
        deleteUser: async (id: string) => { deleted.push(id); return { error: null }; },
      } },
      storage: { from: () => ({ list: async () => ({ data: [], error: null }) }) },
    },
  });
  assert.deepEqual(await startTrial(), { ok: false, reason: "unavailable" });
  assert.deepEqual(deleted, ["partial"]);
});

it("reports busy without creating an account when already at capacity", async () => {
  let created = false;
  const users = Array.from({ length: 50 }, () => ({
    created_at: new Date().toISOString(), app_metadata: { trial: true },
  }));
  Object.assign(globalThis, {
    __trialAdmin: { auth: { admin: {
      listUsers: async () => ({ data: { users }, error: null }),
      createUser: async () => { created = true; throw new Error("must not create"); },
    } } },
  });
  assert.deepEqual(await startTrial(), { ok: false, reason: "busy" });
  assert.equal(created, false);
});

it("signs out and deletes a trial when seeding fails", async () => {
  const deleted: string[] = [];
  let signedOut = false;
  const user = { id: "created", app_metadata: { trial: true } };
  Object.assign(globalThis, {
    __trialAdmin: {
      auth: { admin: {
        listUsers: async () => ({ data: { users: [] }, error: null }),
        createUser: async () => ({ data: { user }, error: null }),
        generateLink: async () => ({ data: { properties: { hashed_token: "test-token" } }, error: null }),
        getUserById: async () => ({ data: { user }, error: null }),
        deleteUser: async (id: string) => { deleted.push(id); return { error: null }; },
      } },
      storage: { from: () => ({ list: async () => ({ data: [], error: null }) }) },
    },
    __trialClient: {
      auth: {
        verifyOtp: async () => ({ error: null }),
        signOut: async () => { signedOut = true; return { error: null }; },
      },
      from: () => ({ insert: async () => ({ error: { message: "seed failure" } }) }),
    },
  });
  assert.deepEqual(await startTrial(), { ok: false, reason: "unavailable" });
  assert.equal(signedOut, true);
  assert.deepEqual(deleted, ["created"]);
});

it("retries cleanup failures without deleting ordinary accounts", async () => {
  const deleted: string[] = [];
  let storageAttempts = 0;
  const expired = { id: "expired", created_at: "2000-01-01T00:00:00Z", app_metadata: { trial: true } };
  const ordinary = { id: "ordinary", created_at: "2000-01-01T00:00:00Z", app_metadata: {} };
  Object.assign(globalThis, {
    __trialAdmin: {
      auth: { admin: {
        listUsers: async () => ({ data: { users: [expired, ordinary] }, error: null }),
        getUserById: async (id: string) => ({ data: { user: id === expired.id ? expired : ordinary }, error: null }),
        deleteUser: async (id: string) => { deleted.push(id); return { error: null }; },
        createUser: async () => ({ data: { user: null }, error: { message: "creation unavailable" } }),
      } },
      storage: { from: () => ({
        list: async () => ++storageAttempts === 1
          ? { data: null, error: { message: "storage unavailable" } }
          : { data: [], error: null },
      }) },
    },
  });
  await startTrial();
  assert.deepEqual(deleted, []);
  await startTrial();
  assert.deepEqual(deleted, ["expired"]);
});

it("lists every page before deleting expired accounts", async () => {
  const deleted: string[] = [];
  const expired = (id: string) => ({ id, created_at: "2000-01-01T00:00:00Z", app_metadata: { trial: true } });
  const first = expired("first");
  const second = expired("second");
  const pages = [[first, ...Array.from({ length: 999 }, () => ({ app_metadata: {} }))], [second]];
  let lists = 0;
  Object.assign(globalThis, {
    __trialAdmin: {
      auth: { admin: {
        listUsers: async () => ({ data: { users: pages[lists++] }, error: null }),
        getUserById: async (id: string) => ({ data: { user: expired(id) }, error: null }),
        deleteUser: async (id: string) => {
          assert.equal(lists, 2, "deleting must not shift unlisted pages");
          deleted.push(id);
          return { error: null };
        },
        createUser: async () => ({ data: { user: null }, error: { message: "creation unavailable" } }),
      } },
      storage: { from: () => ({ list: async () => ({ data: [], error: null }) }) },
    },
  });
  await startTrial();
  assert.deepEqual(deleted, ["first", "second"]);
});

it("does not delete an account that became active before cleanup", async () => {
  const deleted: string[] = [];
  let storageAccessed = false;
  Object.assign(globalThis, {
    __trialAdmin: {
      auth: { admin: {
        listUsers: async () => ({ data: { users: [
          { id: "renewed", created_at: "2000-01-01T00:00:00Z", app_metadata: { trial: true } },
        ] }, error: null }),
        getUserById: async () => ({ data: { user: {
          created_at: new Date().toISOString(), app_metadata: { trial: true },
        } }, error: null }),
        deleteUser: async (id: string) => { deleted.push(id); return { error: null }; },
        createUser: async () => ({ data: { user: null }, error: { message: "creation unavailable" } }),
      } },
      storage: { from: () => { storageAccessed = true; return { list: async () => ({ data: [], error: null }) }; } },
    },
  });
  await startTrial();
  assert.equal(storageAccessed, false);
  assert.deepEqual(deleted, []);
});

it("keeps the original trial if a reset cannot create a replacement", async () => {
  const deleted: string[] = [];
  Object.assign(globalThis, {
    __trialAdmin: {
      auth: { admin: {
        getUserById: async () => ({ data: { user: { app_metadata: { trial: true } } }, error: null }),
        createUser: async () => ({ data: { user: null }, error: { message: "at capacity" } }),
        deleteUser: async (id: string) => { deleted.push(id); return { error: null }; },
      } },
    },
  });
  assert.equal(await resetTrial("original"), false);
  assert.deepEqual(deleted, []);
});

process.on("exit", () => hooks.deregister());
