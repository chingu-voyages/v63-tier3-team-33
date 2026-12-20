import { createClient } from "@supabase/supabase-js";
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { readTrialAccess } from "./access.ts";

function client(response: Response) {
  return createClient("http://supabase.test", "test-key", {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
    global: { fetch: async () => response },
  });
}

describe("trial access", () => {
  for (const status of ["active", "expired", "regular", "missing"] as const) {
    it(`returns ${status} from the authoritative access check`, async () => {
      assert.equal(await readTrialAccess(client(Response.json(status))), status);
    });
  }

  it("fails closed on database errors or unexpected responses", async () => {
    await assert.rejects(readTrialAccess(client(Response.json({ message: "unavailable" }, { status: 500 }))), /Could not check trial access/);
    await assert.rejects(readTrialAccess(client(Response.json("unknown"))), /Invalid trial access status/);
  });
});
