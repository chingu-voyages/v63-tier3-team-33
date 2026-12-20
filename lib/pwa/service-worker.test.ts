import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { runInNewContext } from "node:vm";

type TestEvent = {
  request?: { method: string; mode: string; url: string };
  waitUntil: (promise: Promise<unknown>) => void;
  respondWith: (promise: Promise<Response>) => void;
};

function worker() {
  const handlers: Record<string, (event: TestEvent) => void> = {};
  const removed: string[] = [];
  const added: string[] = [];
  const logged: unknown[][] = [];
  let fetchResponse: () => Promise<Response> = async () => new Response("online");
  let fallback: Response | undefined = new Response("offline");
  let failInstall = false;
  let claimed = false;
  let skipped = false;
  const caches = {
    open: async () => ({
      add: async (request: { url: string }) => {
        if (failInstall) throw new Error("offline page unavailable");
        added.push(request.url);
      },
    }),
    keys: async () => ["eventplanner-offline-v0", "eventplanner-offline-v1", "another-app"],
    delete: async (key: string) => { removed.push(key); return true; },
    match: async (_url: string, options: { cacheName: string }) => {
      assert.equal(options.cacheName, "eventplanner-offline-v1");
      return fallback?.clone();
    },
  };
  const self = {
    location: { origin: "https://event.example" },
    addEventListener: (name: string, handler: (event: TestEvent) => void) => { handlers[name] = handler; },
    skipWaiting: async () => { skipped = true; },
    clients: { claim: async () => { claimed = true; } },
  };
  class WorkerRequest {
    url: string;
    constructor(url: string) { this.url = url; }
  }
  runInNewContext(readFileSync(new URL("../../public/sw.js", import.meta.url), "utf8"), {
    self, caches, Request: WorkerRequest, Response, URL,
    console: { error: (...args: unknown[]) => logged.push(args) },
    fetch: () => fetchResponse(),
  });
  function dispatch(name: string, request?: TestEvent["request"]) {
    let result: Promise<unknown> | undefined;
    handlers[name]({
      request,
      waitUntil: (promise) => { result = promise; },
      respondWith: (promise) => { result = promise; },
    });
    return result;
  }
  return {
    dispatch, added, removed, logged,
    setFetch: (next: () => Promise<Response>) => { fetchResponse = next; },
    removeFallback: () => { fallback = undefined; },
    failInstall: () => { failInstall = true; },
    claimed: () => claimed,
    skipped: () => skipped,
  };
}

const navigation = { method: "GET", mode: "navigate", url: "https://event.example/events/123" };

describe("offline service worker", () => {
  it("installs only the offline page and removes only old app caches", async () => {
    const sw = worker();
    await sw.dispatch("install");
    await sw.dispatch("activate");
    assert.deepEqual(sw.added, ["/offline.html"]);
    assert.deepEqual(sw.removed, ["eventplanner-offline-v0"]);
    assert.equal(sw.skipped(), true);
    assert.equal(sw.claimed(), true);
  });

  it("fails installation when the offline page cannot be cached", async () => {
    const sw = worker();
    sw.failInstall();
    await assert.rejects(sw.dispatch("install")!, /offline page unavailable/);
    assert.equal(sw.skipped(), false);
  });

  it("preserves online responses, including server errors, and falls back on network failure", async () => {
    const sw = worker();
    sw.setFetch(async () => new Response("server error", { status: 500 }));
    const online = await sw.dispatch("fetch", navigation) as Response;
    assert.equal(online.status, 500);
    assert.equal(await online.text(), "server error");
    sw.setFetch(async () => { throw new Error("network unavailable"); });
    const offline = await sw.dispatch("fetch", navigation) as Response;
    assert.equal(await offline.text(), "offline");
  });

  it("does not intercept API, mutation, or cross-origin requests", () => {
    const sw = worker();
    assert.equal(sw.dispatch("fetch", { ...navigation, mode: "cors" }), undefined);
    assert.equal(sw.dispatch("fetch", { ...navigation, method: "POST" }), undefined);
    assert.equal(sw.dispatch("fetch", { ...navigation, url: "https://other.example/" }), undefined);
  });

  it("reports an unavailable fallback as a network error", async () => {
    const sw = worker();
    sw.removeFallback();
    sw.setFetch(async () => { throw new Error("network unavailable"); });
    const response = await sw.dispatch("fetch", navigation) as Response;
    assert.equal(response.type, "error");
    assert.equal(sw.logged.length, 1);
  });
});
