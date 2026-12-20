import { strict as assert } from "node:assert";
import { test } from "node:test";
import { readEventQrColors } from "./branding.ts";

test("event colors validate and normalize, or inherit organization colors", () => {
  const form = new FormData();
  form.set("primaryColor", "abc");
  form.set("secondaryColor", "#123456");
  assert.deepEqual(readEventQrColors(form), { colors: { primary: "#AABBCC", secondary: "#123456" } });
  form.set("secondaryColor", "invalid");
  assert.match(readEventQrColors(form).error ?? "", /valid/);
  form.set("useOrganisationColors", "on");
  assert.deepEqual(readEventQrColors(form), { colors: { primary: null, secondary: null } });
});
