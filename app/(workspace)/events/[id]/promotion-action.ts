"use server";

import { requireUser } from "@/lib/auth/session";
import { getEvent } from "@/lib/events/data";
import { createPromotion, revisePromotion, type PromotionDraft, type PromotionErrors } from "@/lib/promotion/drafts";

export type PromotionState = {
  errors?: PromotionErrors; message?: string; draft?: PromotionDraft; rawText?: string; confirmedFacts?: string;
  requestedAction?: string; stale?: boolean;
};

const messages = {
  configuration: "Draft generation is not configured. Contact your administrator.",
  "rate-limit": "The draft service has reached its limit. Please try again later.",
  unavailable: "The draft service is unavailable. Please try again later.",
  empty: "The draft service returned an incomplete or unsupported response. Please try again.",
  invalid: "Enter a revision request of up to 300 characters and keep each section under 5,000.",
};

export async function requestRevision(draft: PromotionDraft, instruction: string): Promise<{ draft?: PromotionDraft; message?: string }> {
  await requireUser("manager", "admin");
  const result = await revisePromotion(draft, instruction, process.env.NEXT_GEMINI_API_KEY);
  return result.ok ? { draft: result.draft } : { message: messages[result.reason] };
}

export async function generatePromotion(id: string, previous: PromotionState, form: FormData): Promise<PromotionState> {
  const user = await requireUser("manager", "admin");
  let event;
  try {
    event = await getEvent(user.id, id);
  } catch {
    console.error("[promotion] Could not load event.");
    return { message: "We couldn't load this event. Please try again." };
  }
  if (!event) return { message: "This event could not be found." };
  const result = await createPromotion(form, event, process.env.NEXT_GEMINI_API_KEY);
  if (result.ok) return { draft: result.draft };
  if ("errors" in result) return { ...previous, message: undefined, errors: result.errors,
    stale: !!(previous.draft || previous.rawText) };
  if (result.reason === "partial" || result.reason === "unstructured") {
    return {
      message: "The AI response was incomplete or not in the expected format. Review the returned text before using it.",
      draft: result.reason === "partial" ? result.draft : undefined,
      rawText: result.rawText,
      confirmedFacts: result.confirmedFacts,
      requestedAction: result.requestedAction,
    };
  }
  return { ...previous, errors: undefined, message: messages[result.reason],
    stale: !!(previous.draft || previous.rawText) };
}
