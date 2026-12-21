import { generateStructuredContent, type GeminiFailure } from "../analysis/gemini-client.ts";
import { ORGANIZER_ONLY, validateEvent } from "../events/rules.ts";

type EventFacts = { name: string; event_date: string; event_time: string; location: string };
type BriefField = "audience" | "purpose" | "tone" | "callToAction" | "registrationLink";
type Brief = Record<BriefField, string> & { consent: boolean };
export type PromotionErrors = Partial<Record<BriefField | "consent" | "event", string>>;
export type PromotionDraft = { subject: string; email: string; social: string; facts: string; warnings: string[] };
type CreativeCopy = { subject: string; email: string; social: string };

const fields = ["subject", "email", "social"] as const;
const briefFields: BriefField[] = ["audience", "purpose", "tone", "callToAction", "registrationLink"];
const link = /https?:\/\/|www\.|\b[a-z0-9-]+\.(?:com|org|net|io)\b/i;
const dateOrTime = /\b\d{1,4}[-/]\d{1,2}[-/]\d{1,4}\b|\b(?:[01]?\d|2[0-3]):[0-5]\d\b|\b(?:january|february|march|april|may|june|july|august|september|october|november|december)\s+\d{1,2}(?:st|nd|rd|th)?\b|\b\d{1,2}(?:st|nd|rd|th)?\s+(?:of\s+)?(?:january|february|march|april|may|june|july|august|september|october|november|december)\b/i;
const eventTiming = /\b(?:join us|attend|(?:the|our) event (?:is|happens|starts|begins|takes place))\s+(?:(?:on|in|at|this|next)\s+)?(?:today|tomorrow|tonight|noon|midnight|monday|tuesday|wednesday|thursday|friday|saturday|sunday|weekend|week|month|year)\b|\bevent\b[^.!?\n]{0,40}\b(?:on|at)\s+(?:\d{1,4}|monday|tuesday|wednesday|thursday|friday|saturday|sunday|january|february|march|april|may|june|july|august|september|october|november|december)\b/i;
const suspiciousCopy = /https?:\/\/|www\.|\b[a-z0-9-]+\.(?:com|org|net|io)\b|\[[^\]]*\]|\{[^}]*\}|<[^>]*>|\b(?:join us|meet us|gather|gathering|event)\b[^.!?\n]{0,40}\b(?:today|tomorrow|tonight|monday|tuesday|wednesday|thursday|friday|saturday|sunday|sunrise|sunset)\b|\b(?:join us|meet us|gather|held|takes place)\s+(?:at|in)\s+\S+/i;

function readBrief(form: FormData): Brief {
  const field = (name: BriefField) => {
    const value = form.get(name);
    return typeof value === "string" ? value.trim() : "";
  };
  return {
    audience: field("audience"), purpose: field("purpose"), tone: field("tone"),
    callToAction: field("callToAction"), registrationLink: field("registrationLink"),
    consent: form.get("consent") === "on",
  };
}

function validateBrief(brief: Brief, event: EventFacts): PromotionErrors {
  const errors: PromotionErrors = {};
  const names: Record<BriefField, string> = {
    audience: "target audience", purpose: "event purpose", tone: "tone",
    callToAction: "call to action", registrationLink: "registration link",
  };
  for (const field of briefFields) {
    const limit = field === "registrationLink" ? 500 : 300;
    if (!brief[field]) errors[field] = `Enter a ${names[field]}.`;
    else if (brief[field].length > limit) errors[field] = `Use no more than ${limit} characters.`;
  }
  for (const field of ["audience", "purpose", "tone", "callToAction"] as const) {
    const text = brief[field];
    const bookingDeadline = field === "callToAction" && /\b(?:book|register|reserve|rsvp)\b/i.test(text) &&
      /\b(?:by|before|until)\b/i.test(text);
    if (!errors[field] && (link.test(text) || eventTiming.test(text) || (dateOrTime.test(text) && !bookingDeadline))) {
      errors[field] = "Remove event dates, times and links from this field; use the confirmed event details and registration link instead.";
    }
  }
  if (brief.registrationLink && !errors.registrationLink) {
    try {
      const url = new URL(brief.registrationLink);
      if (!["http:", "https:"].includes(url.protocol) || !url.hostname || url.username || url.password ||
          /\s/.test(brief.registrationLink)) throw new Error("Invalid URL");
    } catch {
      errors.registrationLink = "Enter a valid http or https registration link without credentials.";
    }
  }
  const time = event.event_time.replace(/^(\d{2}:\d{2}):00$/, "$1");
  const eventErrors = validateEvent({
    name: event.name, date: event.event_date, time, location: event.location, description: "", attendance: "",
    ...ORGANIZER_ONLY,
  });
  const missing = (["name", "date", "time", "location"] as const).filter((field) => eventErrors[field]);
  if (missing.length) errors.event = `Add or correct the event ${missing.join(", ")} before generating drafts.`;
  if (!brief.consent) errors.consent = "Confirm that you can share the brief with Google.";
  return errors;
}

function isCreativeCopy(value: unknown, source?: CreativeCopy): value is CreativeCopy {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  return fields.every((field) => typeof record[field] === "string" &&
    (!!record[field].trim() || source?.[field] === ""));
}

function formatDraft(copy: CreativeCopy, callToAction: string, facts: string, kept?: { email: string; social: string }): PromotionDraft {
  const withFacts = (text: string, lines = facts) => {
    if (!text.trim()) return kept ? lines : "";
    const body = text.trim();
    const action = body.toLowerCase().includes(callToAction.toLowerCase()) ? "" : `\n\n${callToAction}`;
    return `${body}${action}\n\n${lines}`.trim();
  };
  const email = withFacts(copy.email, kept?.email);
  const social = withFacts(copy.social, kept?.social);
  const warnings = ["AI-generated copy may contain incorrect or invented details. Review it against your records before sharing."];
  if ([copy.subject, copy.email, copy.social].some((text) => {
    const index = text.toLowerCase().indexOf(callToAction.toLowerCase());
    const remainder = index < 0 ? text : text.slice(0, index) + text.slice(index + callToAction.length);
    return suspiciousCopy.test(remainder) || link.test(remainder) || dateOrTime.test(remainder) || eventTiming.test(remainder);
  })) {
    warnings.push("The generated copy may contain unconfirmed event details, links, or placeholders.");
  }
  if (Array.from(social).length > 280) warnings.push("The complete social caption exceeds 280 characters; limits vary by platform.");
  if (copy.subject.length > 160 || /[\r\n]/.test(copy.subject)) warnings.push("Review the email subject length and formatting.");
  return { subject: copy.subject.trim(), email, social, facts, warnings };
}

export async function createPromotion(
  form: FormData,
  event: EventFacts,
  apiKey: string | undefined,
  request: typeof fetch = fetch,
): Promise<{ ok: true; draft: PromotionDraft } | { ok: false; errors: PromotionErrors } |
  { ok: false; reason: "partial"; draft: PromotionDraft; rawText: string; confirmedFacts: string; requestedAction: string } |
  { ok: false; reason: "unstructured"; rawText: string; confirmedFacts: string; requestedAction: string } |
  { ok: false; reason: GeminiFailure }> {
  const brief = readBrief(form);
  const errors = validateBrief(brief, event);
  if (Object.keys(errors).length) return { ok: false, errors };

  const result = await generateStructuredContent([
    "Write an email subject, a short email invitation body, and a short social media caption in plain text.",
    "Use the supplied brief only. Do not invent event facts, benefits, dates, times, locations, links, numbers, placeholders, or details not in the brief.",
    "Do not include event dates, times, locations, links, placeholders, or other event logistics; the application will add confirmed event details separately.",
    "A call to action may say when to register, such as 'book today', but must not claim when the event occurs.",
    "Include the supplied call to action in both the email body and social caption. Preserve supported numbers from the brief.",
    "Write only the promotional prose. Do not use Markdown or sign off with a placeholder.",
    JSON.stringify({ audience: brief.audience, purpose: brief.purpose, tone: brief.tone, callToAction: brief.callToAction }),
  ].join("\n"), fields, isCreativeCopy, apiKey, request, true);
  const facts = `Event: ${event.name}\nDate: ${event.event_date}\nTime: ${event.event_time.replace(/^(\d{2}:\d{2}):00$/, "$1")}\nLocation: ${event.location}\nRegister: ${brief.registrationLink}`;
  if (result.ok) return { ok: true, draft: formatDraft(result.value, brief.callToAction, facts) };
  if (!result.generatedText) return { ok: false, reason: result.reason };
  let parsed: unknown;
  try {
    parsed = JSON.parse(result.generatedText);
  } catch {
    return { ok: false, reason: "unstructured", rawText: result.generatedText, confirmedFacts: facts, requestedAction: brief.callToAction };
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return { ok: false, reason: "unstructured", rawText: result.generatedText, confirmedFacts: facts, requestedAction: brief.callToAction };
  }
  const record = parsed as Record<string, unknown>;
  const field = (name: keyof CreativeCopy) => typeof record[name] === "string" ? record[name] : "";
  const partial = { subject: field("subject"), email: field("email"), social: field("social") };
  if (!fields.some((name) => partial[name].trim())) {
    return { ok: false, reason: "unstructured", rawText: result.generatedText, confirmedFacts: facts, requestedAction: brief.callToAction };
  }
  return { ok: false, reason: "partial", draft: formatDraft(partial, brief.callToAction, facts),
    rawText: result.generatedText, confirmedFacts: facts, requestedAction: brief.callToAction };
}

export async function revisePromotion(
  draft: PromotionDraft,
  instruction: string,
  apiKey: string | undefined,
  request: typeof fetch = fetch,
): Promise<{ ok: true; draft: PromotionDraft } | { ok: false; reason: GeminiFailure | "invalid" }> {
  if (!instruction.trim() || instruction.length > 300 || fields.some((field) => draft[field].length > 5000) ||
      !fields.some((field) => draft[field].trim())) return { ok: false, reason: "invalid" };
  // Unedited confirmed lines skip the AI and are put back word for word.
  const facts = draft.facts.split("\n");
  const lines = (text: string, confirmed: boolean) =>
    text.split("\n").filter((line) => facts.includes(line) === confirmed).join("\n").trim();
  const source = { subject: draft.subject.trim(), email: lines(draft.email, false), social: lines(draft.social, false) };
  const result = await generateStructuredContent([
    "Revise this email subject, email body and social media caption in plain text, following the instruction.",
    "Keep the call to action and any names, dates, times, locations, links and numbers exactly as written. Do not invent details or placeholders.",
    "Return an empty string for any section that is empty. Do not use Markdown.",
    JSON.stringify({ instruction: instruction.trim(), ...source }),
  ].join("\n"), fields, (value): value is CreativeCopy => isCreativeCopy(value, source), apiKey, request);
  if (!result.ok) return { ok: false, reason: result.reason };
  const copy = { ...result.value };
  for (const field of fields) if (!source[field]) copy[field] = "";
  return { ok: true, draft: formatDraft(copy, "", draft.facts, { email: lines(draft.email, true), social: lines(draft.social, true) }) };
}
