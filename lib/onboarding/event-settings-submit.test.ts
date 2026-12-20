import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { EVENT_SETTINGS_MESSAGES, type EventSettingsInput } from "./event-settings-rules.ts";
import { processEventSettings } from "./event-settings-submit.ts";

function validForm(): FormData {
  const form = new FormData();
  form.append("categories", "workshop");
  form.set("currency", "GBP");
  form.set("defaultTicketPrice", "5");
  form.set("timezone", "Europe/London");
  form.set("registration", "open");
  form.set("emailNotifications", "on");
  return form;
}

describe("event settings submission", () => {
  it("validates before attempting a save", async () => {
    const form = validForm();
    form.delete("categories");
    let called = false;
    const result = await processEventSettings(form, async () => { called = true; return { ok: true }; });
    assert.equal(called, false);
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.equal(result.state.errors?.categories, EVENT_SETTINGS_MESSAGES.categoriesMissing);
      assert.equal(result.state.values?.currency, "GBP");
    }
  });

  it("returns an error and retains values when saving fails", async () => {
    const result = await processEventSettings(validForm(), async () => ({ ok: false }));
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.equal(result.state.message, EVENT_SETTINGS_MESSAGES.saveFailed);
      assert.equal(result.state.values?.defaultTicketPrice, "5.00");
    }
  });

  it("only succeeds after valid values are saved", async () => {
    let saved: EventSettingsInput | undefined;
    const result = await processEventSettings(validForm(), async (values) => { saved = values; return { ok: true }; });
    assert.deepEqual(result, { ok: true });
    assert.equal(saved?.defaultTicketPrice, "5.00");
    assert.deepEqual(saved?.categories, ["workshop"]);
  });
});
