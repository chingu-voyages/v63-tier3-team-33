"use server";

import { requireUser } from "@/lib/auth/session";
import { requireOnboardingForEvents } from "@/lib/onboarding/progress";
import { generateEventSuggestions } from "@/lib/events/generate-suggestions";
import { MAX_EVENT_BRIEF, type SuggestionResult } from "@/lib/events/suggestions";

export async function suggestEvent(brief: string, consent: boolean): Promise<SuggestionResult> {
  const user = await requireUser("manager", "admin");
  // AI suggestions are part of creating an event, so they need finished onboarding too.
  await requireOnboardingForEvents(user);
  if (typeof brief !== "string" || !brief.trim() || brief.length > MAX_EVENT_BRIEF) {
    return { ok: false, message: `Enter a brief of up to ${MAX_EVENT_BRIEF.toLocaleString("en-US")} characters.` };
  }
  if (consent !== true) return { ok: false, message: "Confirm that you can share the brief with Google." };
  const result = await generateEventSuggestions(brief.trim(), process.env.NEXT_GEMINI_API_KEY);
  if (result.ok) return { ok: true, suggestions: result.value };
  const messages = {
    configuration: "AI suggestions are not configured. Contact your administrator.",
    "rate-limit": "The AI service has reached its limit. Please try again later.",
    unavailable: "The AI service is unavailable. Please try again later.",
    empty: "The AI service could not produce valid suggestions. Please try again.",
  };
  return { ok: false, message: messages[result.reason] };
}
