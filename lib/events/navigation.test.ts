import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { shouldConfirmHistoryNavigation } from "./navigation.ts";

function navigationEvent(navigationType: string, sameDocument: boolean, cancelable = true): Event {
  return Object.assign(new Event("navigate", { cancelable }), {
    navigationType,
    destination: { sameDocument },
  });
}

describe("unsaved event history navigation", () => {
  it("prompts for cancelable Back or Forward within the app", () => {
    assert.equal(shouldConfirmHistoryNavigation(navigationEvent("traverse", true)), true);
  });

  it("leaves other navigations and native unload warnings alone", () => {
    assert.equal(shouldConfirmHistoryNavigation(navigationEvent("push", true)), false);
    assert.equal(shouldConfirmHistoryNavigation(navigationEvent("traverse", false)), false);
    assert.equal(shouldConfirmHistoryNavigation(navigationEvent("traverse", true, false)), false);
    assert.equal(shouldConfirmHistoryNavigation(new Event("navigate")), false);
  });
});
