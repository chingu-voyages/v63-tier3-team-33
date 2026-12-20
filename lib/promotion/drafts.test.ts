import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createPromotion, revisePromotion, type PromotionDraft } from "./drafts.ts";

const event = { name: "Synthetic Summit", event_date: "2027-04-12", event_time: "09:00:00", location: "Example Hall" };
const copy = { subject: "Join our gathering", email: "Join us to exchange ideas.", social: "Come share ideas with us!" };
const response = (value: unknown) => Response.json({
  candidates: [{ finishReason: "STOP", content: { parts: [{ text: JSON.stringify(value) }] } }],
});

function brief() {
  const form = new FormData();
  form.set("audience", "Local makers");
  form.set("purpose", "Exchange ideas");
  form.set("tone", "Friendly");
  form.set("callToAction", "Register now");
  form.set("registrationLink", "https://example.com/register?event=one&ref=two");
  form.set("consent", "on");
  return form;
}

describe("promotional drafts", () => {
  it("requests only the brief and inserts confirmed facts into both drafts", async () => {
    const request: typeof fetch = async (_url, options) => {
      const payload = JSON.parse(String(options?.body));
      const prompt = payload.contents[0].parts[0].text;
      assert.match(prompt, /do not invent event facts/i);
      assert.match(prompt, /call to action may say when to register/i);
      assert.deepEqual(JSON.parse(prompt.split("\n").at(-1)), {
        audience: "Local makers", purpose: "Exchange ideas", tone: "Friendly", callToAction: "Register now",
      });
      assert.ok(!prompt.includes(event.name));
      assert.ok(!prompt.includes("https://example.com"));
      assert.deepEqual(payload.generationConfig.responseJsonSchema.required, ["subject", "email", "social"]);
      return response(copy);
    };
    const result = await createPromotion(brief(), event, "synthetic-key", request);
    assert.ok(result.ok);
    assert.equal(result.draft.subject, copy.subject);
    for (const draft of [result.draft.email, result.draft.social]) {
      for (const fact of [event.name, event.event_date, "09:00", event.location, "https://example.com/register?event=one&ref=two"]) {
        assert.ok(draft.includes(fact), fact);
      }
    }
  });

  it("requests missing event facts, brief fields and consent before calling the provider", async () => {
    let called = false;
    const request: typeof fetch = async () => { called = true; return response(copy); };
    const result = await createPromotion(new FormData(), { ...event, event_date: "", event_time: "", location: "" }, "key", request);
    assert.ok(!result.ok && "errors" in result);
    assert.match(result.errors.event ?? "", /date, time, location/);
    for (const field of ["audience", "purpose", "tone", "callToAction", "registrationLink", "consent"] as const) {
      assert.ok(result.errors[field], field);
    }
    assert.equal(called, false);
  });

  it("rejects malformed, credentialed and oversized registration links without generating", async () => {
    for (const link of ["javascript:alert(1)", "https://user:pass@example.com", "https://example.com/\nfoo", `https://example.com/${"a".repeat(501)}`]) {
      const form = brief();
      form.set("registrationLink", link);
      const request: typeof fetch = async () => { throw new Error("Must not call provider"); };
      const result = await createPromotion(form, event, "key", request);
      assert.ok(!result.ok && "errors" in result && result.errors.registrationLink, link);
    }
  });

  it("returns generated copy with warnings when it contains potentially invented logistics", async () => {
    for (const text of ["We will gather tomorrow.", "Join us in Paris.", "Join us on Monday.",
      "Visit [registration link].", "Register at wrong.com"]) {
      const result = await createPromotion(brief(), event, "key", async () => response({ ...copy, email: text }));
      assert.ok(result.ok, text);
      assert.ok(result.draft.email.includes(text));
      assert.ok(result.draft.warnings.some((warning) => warning.includes("unconfirmed")), text);
    }
  });

  it("rejects event logistics in the brief before contacting the provider", async () => {
    for (const [field, text] of [["purpose", "Join us on 12/04/2027"], ["purpose", "Gather on May 12"],
      ["callToAction", "Register for the event on 5/12/2027 by 5:00"],
      ["audience", "Visit https://wrong.example"],
      ["tone", "The event takes place tomorrow"]] as const) {
      const form = brief();
      form.set(field, text);
      let called = false;
      const result = await createPromotion(form, event, "key", async () => { called = true; return response(copy); });
      assert.ok(!result.ok && "errors" in result && result.errors[field], text);
      assert.equal(called, false);
    }
  });

  it("allows ordinary uses of may in promotional prose", async () => {
    const result = await createPromotion(brief(), event, "key",
      async () => response({ ...copy, email: "May we invite you to join us?" }));
    assert.ok(result.ok);
  });

  it("accepts ordinary calls to action without treating them as event dates", async () => {
    for (const callToAction of ["Book your spot now", "Book your spot today", "Register for our event today",
      "Book your spot this weekend", "March forward and book now", "Register on Friday", "Book by noon", "Book by 5:00",
      "Explore 3D art", "Save 20% today"]) {
      const form = brief();
      form.set("callToAction", callToAction);
      const result = await createPromotion(form, event, "key", async () =>
        response({ ...copy, email: `${callToAction}!`, social: `${callToAction}!` }));
      assert.ok(result.ok, callToAction);
      assert.match(result.draft.email, new RegExp(callToAction));
      assert.match(result.draft.social, new RegExp(callToAction));
      assert.equal(result.draft.warnings.some((warning) => warning.includes("unconfirmed")), false, callToAction);
    }
  });

  it("adds the requested call to action when the model omits it", async () => {
    const form = brief();
    form.set("callToAction", "Book your spot now");
    const result = await createPromotion(form, event, "key", async () => response(copy));
    assert.ok(result.ok);
    assert.match(result.draft.email, /Book your spot now/);
    assert.match(result.draft.social, /Book your spot now/);
  });

  it("returns a partial response and preserves generated text when the model omits a section", async () => {
    const result = await createPromotion(brief(), event, "key", async () => response({ subject: "Hello", social: "Join us" }));
    assert.ok(!result.ok && "draft" in result);
    assert.equal(result.draft.subject, "Hello");
    assert.match(result.draft.social, /Join us/);
    assert.equal(result.draft.email, "");
  });

  it("returns unstructured text when the provider generated malformed JSON", async () => {
    const raw = "A partially generated invitation";
    const result = await createPromotion(brief(), event, "key", async () => Response.json({
      candidates: [{ finishReason: "MAX_TOKENS", content: { parts: [{ text: raw }] } }],
    }));
    assert.ok(!result.ok && "rawText" in result);
    assert.equal(result.rawText, raw);
    assert.match(result.confirmedFacts, /Synthetic Summit/);
    assert.equal(result.requestedAction, "Register now");
    const stopped = await createPromotion(brief(), event, "key", async () => Response.json({
      candidates: [{ finishReason: "STOP", content: { parts: [{ text: raw }] } }],
    }));
    assert.ok(!stopped.ok && "rawText" in stopped);
    assert.equal(stopped.rawText, raw);
  });

  it("does not expose safety-blocked provider content", async () => {
    const result = await createPromotion(brief(), event, "key", async () => Response.json({
      candidates: [{ finishReason: "SAFETY", content: { parts: [{ text: "blocked output" }] } }],
    }));
    assert.deepEqual(result, { ok: false, reason: "empty" });
  });

  it("warns when the complete social caption exceeds 280 characters", async () => {
    const longEvent = { ...event, location: "A".repeat(220) };
    const result = await createPromotion(brief(), longEvent, "key", async () => response(copy));
    assert.ok(result.ok);
    assert.ok(result.draft.social.length > 280);
    assert.ok(result.draft.warnings.some((warning) => warning.includes("280")));
  });

  it("surfaces provider and configuration errors", async () => {
    assert.deepEqual(await createPromotion(brief(), event, undefined), { ok: false, reason: "configuration" });
    assert.deepEqual(await createPromotion(brief(), event, "key", async () => new Response(null, { status: 429 })),
      { ok: false, reason: "rate-limit" });
    assert.deepEqual(await createPromotion(brief(), event, "key", async () => new Response("bad json")),
      { ok: false, reason: "empty" });
  });
});

describe("draft revisions", () => {
  const facts = "Event: Synthetic Summit\nTime: 09:00\nRegister: https://example.com/register";
  const draft: PromotionDraft = { subject: "Hello", email: `My edited invitation.\n\n${facts}`, social: `Join in!\n\n${facts}`, facts, warnings: [] };

  it("sends edited copy and the instruction, and keeps confirmed details verbatim", async () => {
    const result = await revisePromotion(draft, " Make it shorter ", "key", async (_url, options) => {
      const prompt = JSON.parse(String(options?.body)).contents[0].parts[0].text;
      assert.deepEqual(JSON.parse(prompt.split("\n").at(-1)),
        { instruction: "Make it shorter", subject: "Hello", email: "My edited invitation.", social: "Join in!" });
      return response(copy);
    });
    assert.ok(result.ok);
    assert.equal(result.draft.email, `${copy.email}\n\n${facts}`);
    assert.equal(result.draft.social, `${copy.social}\n\n${facts}`);
  });

  it("respects removed detail lines and cleared sections", async () => {
    const edited = { ...draft, email: "Hi\n\nTime: 09:00", social: "" };
    const result = await revisePromotion(edited, "Friendlier", "key", async () => response({ ...copy, social: "" }));
    assert.ok(result.ok);
    assert.equal(result.draft.email, `${copy.email}\n\nTime: 09:00`);
    assert.equal(result.draft.social, "");
  });

  it("rejects invalid requests and incomplete revisions", async () => {
    for (const instruction of [" ", "x".repeat(301)]) {
      assert.deepEqual(await revisePromotion(draft, instruction, "key"), { ok: false, reason: "invalid" });
    }
    assert.deepEqual(await revisePromotion(draft, "Shorter", "key", async () => response({ ...copy, email: "" })),
      { ok: false, reason: "empty" });
  });
});
