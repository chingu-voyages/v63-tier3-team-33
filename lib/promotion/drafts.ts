import { generateStructuredContent, type GeminiFailure } from "../analysis/gemini-client.ts";
import { validateEvent } from "../events/rules.ts";

type EventFacts = { name: string; event_date: string; event_time: string; location: string };
type BriefField = "audience" | "purpose" | "tone" | "callToAction" | "registrationLink";
type Brief = Record<BriefField, string> & { consent: boolean };
export type PromotionErrors = Partial<Record<BriefField | "consent" | "event", string>>;
export type PromotionDraft = { subject: string; email: string; social: string };
type CreativeCopy = { subject: string; email: string; social: string };

const fields = ["subject", "email", "social"] as const;
const briefFields: BriefField[] = ["audience", "purpose", "tone", "callToAction", "registrationLink"];

const link = /https?:\/\/|www\.|\b[a-z0-9-]+\.(?:com|org|net|io)\b/i;
const dateOrTime = /\b\d{1,4}[-/]\d{1,2}[-/]\d{1,4}\b|\b(?:[01]?\d|2[0-3]):[0-5]\d\b|\b(?:january|february|march|april|may|june|july|august|september|october|november|december)\s+\d{1,2}(?:st|nd|rd|th)?\b|\b\d{1,2}(?:st|nd|rd|th)?\s+(?:of\s+)?(?:january|february|march|april|may|june|july|august|september|october|november|december)\b/i;
const eventTiming = /\b(?:join us|attend|(?:the|our) event (?:is|happens|starts|begins|takes place))\s+(?:(?:on|in|at|this|next)\s+)?(?:today|tomorrow|tonight|noon|midnight|monday|tuesday|wednesday|thursday|friday|saturday|sunday|weekend|week|month|year)\b|\bevent\b[^.!?\n]{0,40}\b(?:on|at)\s+(?:\d{1,4}|monday|tuesday|wednesday|thursday|friday|saturday|sunday|january|february|march|april|may|june|july|august|september|october|november|december)\b/i;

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
  });
  const missing = (["name", "date", "time", "location"] as const).filter((field) => eventErrors[field]);
  if (missing.length) errors.event = `Add or correct the event ${missing.join(", ")} before generating drafts.`;
  if (!brief.consent) errors.consent = "Confirm that you can share the brief with Google.";
  return errors;
}

function isCreativeCopy(value: unknown): value is CreativeCopy {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  const forbidden = /\d|\[[^\]]*\]|\{[^}]*\}|<[^>]*>|\b(?:tbd|https?|www|today|tomorrow|tonight|noon|midnight|monday|tuesday|wednesday|thursday|friday|saturday|sunday|january|february|march|april|june|july|august|september|october|november|december)\b|\b(?:this|next)\s+(?:morning|afternoon|evening|week|weekend|month|year)\b|\b[a-z0-9-]+\.(?:com|org|net|io)\b/i;
  return fields.every((field) => typeof record[field] === "string" && !!record[field].trim() &&
    record[field].length <= (field === "subject" ? 160 : field === "social" ? 200 : 1600) &&
    !forbidden.test(record[field]) && !/\b(?:in|on|by|for|during|through|until|from)\s+may\b/i.test(record[field]) &&
    (field !== "subject" || !/[\r\n]/.test(record[field])));
}

export async function createPromotion(
  form: FormData,
  event: EventFacts,
  apiKey: string | undefined,
  request: typeof fetch = fetch,
): Promise<{ ok: true; draft: PromotionDraft } | { ok: false; errors: PromotionErrors } |
  { ok: false; reason: GeminiFailure }> {
  const brief = readBrief(form);
  const errors = validateBrief(brief, event);
  if (Object.keys(errors).length) return { ok: false, errors };

  const result = await generateStructuredContent([
    "Write an email subject, a short email invitation body, and a short social media caption in plain text.",
    "Use the supplied brief only. Do not invent event facts, benefits, dates, times, locations, links, numbers, placeholders, or details not in the brief.",
    "Do not include dates, days of the week, months, numbers, links, placeholders, or event logistics; the application will add confirmed event details separately.",
    "Write only the promotional prose. Do not use Markdown or sign off with a placeholder.",
    JSON.stringify({ audience: brief.audience, purpose: brief.purpose, tone: brief.tone, callToAction: brief.callToAction }),
  ].join("\n"), fields, isCreativeCopy, apiKey, request);
  if (!result.ok) return result;

  const facts = `Event: ${event.name}\nDate: ${event.event_date}\nTime: ${event.event_time.replace(/^(\d{2}:\d{2}):00$/, "$1")}\nLocation: ${event.location}\nRegister: ${brief.registrationLink}`;
  return {
    ok: true,
    draft: {
      subject: result.value.subject.trim(),
      email: `${result.value.email.trim()}\n\n${facts}`,
      social: `${result.value.social.trim()}\n\n${facts}`,
    },
  };
}
