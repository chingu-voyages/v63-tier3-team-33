"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth/session";
import { getEvent } from "@/lib/events/data";
import { generateAnalysis } from "@/lib/analysis/gemini";
import { saveAnalysis, type SavedAnalysis } from "@/lib/analysis/data";
import { readAnalysisForm, validateAnalysis, type AnalysisErrors } from "@/lib/analysis/rules";

export type AnalysisState = { errors?: AnalysisErrors; message?: string; saved?: SavedAnalysis };

export async function analyzeEvent(id: string, previous: AnalysisState, form: FormData): Promise<AnalysisState> {
  const user = await requireUser("manager", "admin");
  let event;
  try {
    event = await getEvent(user.id, id);
  } catch {
    console.error("[analysis] Could not load event.");
    return { saved: previous.saved, message: "We couldn't load this event. Please try again." };
  }
  if (!event) return { saved: previous.saved, message: "This event could not be found." };
  const { errors, metrics } = validateAnalysis(readAnalysisForm(form), event, new Date());
  if (Object.keys(errors).length) return { saved: previous.saved, errors };

  const result = await generateAnalysis(metrics, event, process.env.NEXT_GEMINI_API_KEY);
  if (result.ok) {
    let saved: SavedAnalysis;
    try {
      saved = await saveAnalysis(event.id, metrics, result.report);
    } catch (error) {
      console.error("[analysis] Could not save event report.", error);
      return { saved: previous.saved, message: "The analysis was generated but could not be saved. Please try again." };
    }
    revalidatePath(`/events/${event.id}`);
    return { saved };
  }
  const messages = {
    configuration: "Analysis is not configured. Contact your administrator.",
    "rate-limit": "The analysis service has reached its limit. Please try again later.",
    unavailable: "The analysis service is unavailable. Please try again later.",
    empty: "The analysis service could not produce a response. Please try again.",
  };
  return { saved: previous.saved, message: messages[result.reason] };
}
