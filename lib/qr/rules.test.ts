import { strict as assert } from "node:assert";
import { test } from "node:test";
import { invitePath, inviteReturnPath, inviteToken, isPhone, scannerReturnPath, ticketPayload, ticketToken } from "./rules.ts";

test("ticket payloads accept only the complete versioned UUID", () => {
  const token = "b1000000-0000-0000-0000-000000000001";
  assert.equal(ticketToken(ticketPayload(token)), token);
  assert.equal(ticketToken(`ep1:${token}/extra`), null);
  assert.equal(ticketToken(`https://example.test/${token}`), null);
  assert.equal(ticketToken("ep1:not-a-token"), null);
});

test("scanner return paths cannot redirect elsewhere", () => {
  const path = "/events/b1000000-0000-0000-0000-000000000001/scan";
  assert.equal(scannerReturnPath(path), path);
  for (const invalid of [`${path}?next=//evil.test`, `//evil.test${path}`, `${path}/..`, null]) {
    assert.equal(scannerReturnPath(invalid), "");
  }
});

test("invite return paths accept only the exact invite path", () => {
  const token = "b1000000-0000-0000-0000-000000000001";
  assert.equal(inviteReturnPath(invitePath(token)), `/invite/${token}`);
  assert.equal(inviteToken(`/invite/${token.toUpperCase()}`), token);
  for (const invalid of [`/invite/${token}?x=1`, `//invite/${token}`, `/invite/${token}/`, "/invite/nope", null]) {
    assert.equal(inviteReturnPath(invalid), "");
  }
});

test("phone detection excludes desktops and tablets", () => {
  assert.equal(isPhone("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)"), true);
  assert.equal(isPhone("Mozilla/5.0 (Linux; Android 14; Pixel) AppleWebKit Mobile"), true);
  assert.equal(isPhone("Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X)"), false);
  assert.equal(isPhone("Mozilla/5.0 (Windows NT 10.0; Win64; x64)"), false);
});
