"use server";

import { requireUser } from "@/lib/auth/session";
import { getEvent } from "@/lib/events/data";
import { generateAnalysis, type AnalysisReport } from "@/lib/analysis/gemini";
import { readAnalysisForm, validateAnalysis, type AnalysisErrors } from "@/lib/analysis/rules";

export type AnalysisState = { errors?: AnalysisErrors; message?: string; report?: AnalysisReport };

export async function analyzeEvent(id: string, _previous: AnalysisState, form: FormData): Promise<AnalysisState> {
  const user = await requireUser("manager", "admin");
  let event;
  try {
    event = await getEvent(user.id, id);
  } catch {
    console.error("[analysis] Could not load event.");
    return { message: "We couldn't load this event. Please try again." };
  }
  if (!event) return { message: "This event could not be found." };
  const { errors, metrics } = validateAnalysis(readAnalysisForm(form), event, new Date());
  if (Object.keys(errors).length) return { errors };

  const result = await generateAnalysis(metrics, process.env.NEXT_GEMINI_API_KEY);
  if (result.ok) return { report: result.report };
  const messages = {
    configuration: "Analysis is not configured. Contact your administrator.",
    "rate-limit": "The analysis service has reached its limit. Please try again later.",
    unavailable: "The analysis service is unavailable. Please try again later.",
    empty: "The analysis service could not produce a response. Please try again.",
  };
  return { message: messages[result.reason] };
}
