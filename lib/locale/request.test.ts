// Run with `npm test`. Checks the server helpers against real Accept-Language
// headers, with next/headers mocked the same way lib/trial/session-guard.test.ts mocks Next.
import assert from "node:assert/strict";
import { describe, it } from "node:test";

const registerHooks = Reflect.get(await import("node:module"), "registerHooks");
if (typeof registerHooks !== "function") throw new Error("Node module hooks are required for this test");

const mocks: Record<string, string> = {
  "server-only": "",
  // React's cache() dedupes per request; outside a request it simply calls through.
  react: "export const cache = (fn) => fn;",
  "next/headers": "export async function headers() { return new Headers({ 'accept-language': globalThis.__acceptLanguage ?? '' }); }",
};

const hooks = registerHooks({
  resolve(specifier: string, context: { parentURL?: string }, nextResolve: (specifier: string, context: object) => unknown) {
    if (specifier in mocks) {
      return { url: `data:text/javascript,${encodeURIComponent(mocks[specifier])}`, shortCircuit: true };
    }
    if (specifier.startsWith("./") && !/\.[^/]+$/.test(specifier) && context.parentURL?.startsWith("file:")) {
      return { url: new URL(`${specifier}.ts`, context.parentURL).href, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});

const { getRequestLocale, localized } = await import("./request.ts");

function browser(acceptLanguage: string | undefined) {
  Reflect.set(globalThis, "__acceptLanguage", acceptLanguage);
}

describe("request locale", () => {
  it("spells it organization for readers in the US", async () => {
    browser("en-US,en;q=0.9");
    assert.deepEqual(await getRequestLocale(), { locale: "en-US", spelling: "american" });
    assert.equal(await localized("Step 1: Organisation Setup"), "Step 1: Organization Setup");
  });

  it("spells it organisation for readers in the UK, Nigeria and Australia", async () => {
    for (const header of ["en-GB,en;q=0.9", "en-NG", "en-AU,en;q=0.8"]) {
      browser(header);
      assert.equal(await localized("Tell us about your organization."), "Tell us about your organisation.", header);
    }
  });

  it("keeps the app's default spelling when the browser sends no language", async () => {
    browser(undefined);
    assert.deepEqual(await getRequestLocale(), { locale: undefined, spelling: "british" });
    assert.equal(await localized("Organisation"), "Organisation");
  });
});

process.on("exit", () => hooks.deregister());
