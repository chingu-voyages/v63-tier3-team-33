import { strict as assert } from "node:assert";
import { test } from "node:test";
import { loadQr } from "@journey-to-code/symbology";
import { styledQr } from "@journey-to-code/symbology/style";
import { QR_PRESETS, invitePath, qrPresetFor, ticketPayload } from "./rules.ts";
import { renderQrWithFallback } from "./browser.ts";

test("each random preset verifies branded tickets and scanner links", async () => {
  const qr = await loadQr();
  const logo = { href: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLttAAAAABJRU5ErkJggg==", size: 0.14, padding: 0.5 };
  const payloads = [
    ticketPayload("b1000000-0000-0000-0000-000000000001"),
    "https://event-planner.example.test/events/b1000000-0000-0000-0000-000000000001/scan",
  ];
  for (const payload of payloads) {
    assert.equal(qrPresetFor(payload), qrPresetFor(payload));
    for (const preset of QR_PRESETS) {
      const result = styledQr(qr, payload, {
        preset, logo,
        colors: { foreground: "#6D28D9", background: "#ffffff", eyeFrame: "#6D28D9", eyeBall: "#6D28D9" },
      });
      assert.equal(result.report.verified, true);
      assert.ok(result.svg, `${preset}: ${result.report.errors.join(", ")}`);
      assert.ok(result.parts?.logo);
    }
  }
});

test("event invite links verify with the call-to-action frame", async () => {
  const qr = await loadQr();
  const url = `https://event-planner.example.test${invitePath("b1000000-0000-0000-0000-000000000001")}`;
  for (const preset of QR_PRESETS) {
    const result = styledQr(qr, url, {
      preset,
      colors: { foreground: "#6D28D9", background: "#ffffff", eyeFrame: "#6D28D9", eyeBall: "#6D28D9" },
      frame: { text: "SCAN TO JOIN", color: "#6D28D9", textColor: "#ffffff" },
    });
    assert.equal(result.report.verified, true, `${preset}: ${result.report.errors.join(", ")}`);
    assert.ok(result.svg?.includes("SCAN TO JOIN"));
  }
});

test("QR rendering retries without a logo and then uses plain black", () => {
  const renders = [
    () => { throw new Error("logo failed"); },
    () => ({ verified: false }),
    () => ({ verified: true }),
  ];
  assert.equal(renderQrWithFallback(renders, (result) => result.verified).value.verified, true);
});
