"use server";

import { requireUser } from "@/lib/auth/session";
import { getEvent } from "@/lib/events/data";
import { createPromotion, type PromotionDraft, type PromotionErrors } from "@/lib/promotion/drafts";

export type PromotionState = { errors?: PromotionErrors; message?: string; draft?: PromotionDraft };

export async function generatePromotion(id: string, _previous: PromotionState, form: FormData): Promise<PromotionState> {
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
  if ("errors" in result) return { errors: result.errors };
  const messages = {
    configuration: "Draft generation is not configured. Contact your administrator.",
    "rate-limit": "The draft service has reached its limit. Please try again later.",
    unavailable: "The draft service is unavailable. Please try again later.",
    empty: "The draft service returned an incomplete or unsupported response. Please try again.",
  };
  return { message: messages[result.reason] };
}
