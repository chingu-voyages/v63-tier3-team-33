import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { validateProfile } from "./profile.ts";

describe("validateProfile", () => {
  it("accepts a name with an optional HTTPS avatar", () => {
    assert.equal(validateProfile("Jane Doe", ""), undefined);
    assert.equal(validateProfile("Jane Doe", "https://example.com/avatar.png"), undefined);
  });
  it("rejects missing and oversized names", () => {
    assert.ok(validateProfile("", ""));
    assert.ok(validateProfile("a".repeat(101), ""));
  });
  it("rejects malformed, insecure, credentialed and oversized URLs", () => {
    for (const url of ["https://", "http://example.com", "https://user:pass@example.com", `https://example.com/${"a".repeat(2048)}`]) {
      assert.ok(validateProfile("Jane", url), url);
    }
  });
});
