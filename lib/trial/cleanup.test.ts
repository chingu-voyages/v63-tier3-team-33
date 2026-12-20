import { createClient } from "@supabase/supabase-js";
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { cleanUpExpiredTrials, deleteTrial } from "./cleanup.ts";
import { isAuthorizedCronRequest } from "./schedule.ts";

type Account = { id: string; created_at: string; app_metadata: { trial?: boolean } };

function account(number: number, trial: boolean, createdAt = "2026-01-01T00:00:00Z"): Account {
  return {
    id: `a0000000-0000-4000-8000-${String(number).padStart(12, "0")}`,
    created_at: createdAt,
    app_metadata: { trial },
  };
}

function trialService(initial: Account[]) {
  const users = new Map(initial.map((user) => [user.id, user]));
  const files = new Map<string, string[]>();
  const operations: string[] = [];
  let failure: "list-users" | "list-users-page-2" | "list-logos" | "remove-logos" | "delete-user" | null = null;
  const fetcher: typeof fetch = async (input, init) => {
    const request = new Request(input, init);
    const url = new URL(request.url);
    if (url.pathname === "/auth/v1/admin/users" && request.method === "GET") {
      operations.push(`page:${url.searchParams.get("page")}`);
      const page = Number(url.searchParams.get("page"));
      if (failure === "list-users" || (failure === "list-users-page-2" && page === 2)) {
        return Response.json({ message: "listing failed" }, { status: 500 });
      }
      const perPage = Number(url.searchParams.get("per_page"));
      return Response.json({ users: [...users.values()].slice((page - 1) * perPage, page * perPage), aud: "authenticated" });
    }
    if (url.pathname.startsWith("/auth/v1/admin/users/")) {
      const id = url.pathname.split("/").pop() ?? "";
      const user = users.get(id);
      if (!user) return Response.json({ message: "User not found" }, { status: 404 });
      if (request.method === "GET") return Response.json(user);
      operations.push(`delete:${id}`);
      if (failure === "delete-user") return Response.json({ message: "delete failed" }, { status: 500 });
      users.delete(id);
      return Response.json({});
    }
    if (url.pathname === "/storage/v1/object/list/organisation-logos") {
      const body: { prefix: string; limit: number; offset: number } = await request.json();
      operations.push(`list:${body.prefix}`);
      if (failure === "list-logos") return Response.json({ message: "list failed" }, { status: 500 });
      const [id, ...parts] = body.prefix.split("/");
      const prefix = parts.length ? `${parts.join("/")}/` : "";
      const entries = new Map<string, { name: string; id: string | null }>();
      for (const path of files.get(id) ?? []) {
        if (!path.startsWith(prefix)) continue;
        const [name, ...rest] = path.slice(prefix.length).split("/");
        entries.set(name, { name, id: rest.length ? null : "file" });
      }
      return Response.json([...entries.values()].slice(body.offset, body.offset + body.limit));
    }
    if (url.pathname === "/storage/v1/object/organisation-logos" && request.method === "DELETE") {
      const body: { prefixes: string[] } = await request.json();
      operations.push("remove");
      if (failure === "remove-logos") return Response.json({ message: "remove failed" }, { status: 500 });
      for (const prefix of body.prefixes) {
        const [id, ...parts] = prefix.split("/");
        const name = parts.join("/");
        files.set(id, (files.get(id) ?? []).filter((file) => file !== name));
      }
      return Response.json([]);
    }
    throw new Error(`Unexpected request: ${request.method} ${url.pathname}`);
  };
  const client = createClient("http://supabase.test", "test-key", {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
    global: { fetch: fetcher },
  });
  return { client, users, files, operations, fail: (value: typeof failure) => { failure = value; } };
}

const now = new Date("2026-01-02T00:00:00Z");

describe("trial cleanup schedule", () => {
  it("accepts only the configured cron bearer secret", () => {
    assert.equal(isAuthorizedCronRequest("Bearer cron-secret", "cron-secret"), true);
    assert.equal(isAuthorizedCronRequest("Bearer wrong", "cron-secret"), false);
    assert.equal(isAuthorizedCronRequest(null, "cron-secret"), false);
    assert.equal(isAuthorizedCronRequest("Bearer cron-secret", undefined), false);
  });
});

describe("trial cleanup", () => {
  it("lists every page before deleting and is safe to repeat", async () => {
    const first = account(1, true);
    const last = account(1002, true);
    const ordinary = Array.from({ length: 1000 }, (_, index) => account(index + 2, false));
    const active = account(1003, true, "2026-01-01T12:00:00Z");
    const service = trialService([first, ...ordinary, last, active]);
    assert.equal(await cleanUpExpiredTrials(service.client, now), 1);
    assert.ok(service.operations.indexOf("page:2") < service.operations.indexOf(`delete:${first.id}`));
    assert.equal(service.users.has(first.id), false);
    assert.equal(service.users.has(last.id), false);
    assert.equal(service.users.size, ordinary.length + 1);
    assert.equal(await cleanUpExpiredTrials(service.client, now), 1);
  });

  it("does not delete ordinary accounts or their logos", async () => {
    const user = account(1, false);
    const service = trialService([user]);
    service.files.set(user.id, ["logo.png"]);
    assert.equal(await deleteTrial(service.client, user.id), false);
    assert.equal(service.users.has(user.id), true);
    assert.deepEqual(service.files.get(user.id), ["logo.png"]);
    assert.deepEqual(service.operations, []);
  });

  it("does not delete a trial when its creation time is invalid", async () => {
    const user = account(1, true, "invalid");
    const service = trialService([user]);
    assert.equal(await cleanUpExpiredTrials(service.client, now), 1);
    assert.equal(service.users.has(user.id), true);
  });

  it("removes all paginated and nested trial logos before deleting the account", async () => {
    const user = account(1, true);
    const service = trialService([user]);
    service.files.set(user.id, [...Array.from({ length: 205 }, (_, i) => `logo-${i}.png`), "nested/logo.png"]);
    assert.equal(await deleteTrial(service.client, user.id), true);
    assert.deepEqual(service.files.get(user.id), []);
    assert.equal(service.users.has(user.id), false);
  });

  for (const failure of ["list-logos", "remove-logos", "delete-user"] as const) {
    it(`preserves the account after ${failure} failure and retries safely`, async () => {
      const user = account(1, true);
      const service = trialService([user]);
      service.files.set(user.id, ["logo.png"]);
      service.fail(failure);
      assert.equal(await cleanUpExpiredTrials(service.client, now), 0);
      assert.equal(service.users.has(user.id), true);
      if (failure !== "delete-user") assert.deepEqual(service.files.get(user.id), ["logo.png"]);
      service.fail(null);
      assert.equal(await cleanUpExpiredTrials(service.client, now), 0);
      assert.equal(service.users.has(user.id), false);
      assert.deepEqual(service.files.get(user.id), []);
    });
  }

  it("does not delete anything when listing accounts fails", async () => {
    const user = account(1, true);
    const service = trialService([user]);
    service.fail("list-users");
    assert.equal(await cleanUpExpiredTrials(service.client, now), null);
    assert.equal(service.users.has(user.id), true);
  });

  it("does not delete earlier pages when a later account page fails", async () => {
    const user = account(1, true);
    const service = trialService([user, ...Array.from({ length: 1000 }, (_, index) => account(index + 2, false))]);
    service.fail("list-users-page-2");
    assert.equal(await cleanUpExpiredTrials(service.client, now), null);
    assert.equal(service.users.has(user.id), true);
    assert.equal(service.operations.some((operation) => operation.startsWith("delete:")), false);
  });
});
