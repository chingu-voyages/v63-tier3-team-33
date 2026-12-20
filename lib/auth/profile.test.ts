import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { AVATAR_MAX_BYTES, avatarBytesMatchType, validateAvatar, validateProfile } from "./profile.ts";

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

describe("avatar uploads", () => {
  it("limits uploads to PNG and JPEG files at most 2MB", () => {
    assert.equal(validateAvatar({ type: "image/png", size: AVATAR_MAX_BYTES }), undefined);
    assert.ok(validateAvatar({ type: "image/svg+xml", size: 12 }));
    assert.ok(validateAvatar({ type: "image/jpeg", size: AVATAR_MAX_BYTES + 1 }));
  });
  it("rejects files whose bytes do not match their declared type", () => {
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    assert.equal(avatarBytesMatchType(png, "image/png"), true);
    assert.equal(avatarBytesMatchType(new Uint8Array([0xff, 0xd8, 0xff]), "image/jpeg"), true);
    assert.equal(avatarBytesMatchType(png, "image/jpeg"), false);
    assert.equal(avatarBytesMatchType(new Uint8Array([0xff, 0xd8]), "image/jpeg"), false);
  });
});
