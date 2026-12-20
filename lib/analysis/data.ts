import "server-only";
import { createClient } from "@/lib/supabase/server";
import { isSavedReport, type AnalysisReport, type SavedReport } from "./gemini";
import { isAnalysisMetrics, type AnalysisMetrics } from "./rules";

export type SavedAnalysis = {
  metrics: AnalysisMetrics;
  report: SavedReport;
  generatedAt: string;
};

export async function getAnalysis(eventId: string): Promise<SavedAnalysis | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("event_reports")
    .select("metrics, report, generated_at").eq("event_id", eventId)
    .maybeSingle<{ metrics: unknown; report: unknown; generated_at: unknown }>();
  if (error) throw new Error(`Could not load event report: ${error.message}`);
  if (!data) return null;
  if (!isAnalysisMetrics(data.metrics) || !isSavedReport(data.report) ||
      typeof data.generated_at !== "string" || !Number.isFinite(Date.parse(data.generated_at))) {
    throw new Error("Could not load event report: invalid saved data.");
  }
  return { metrics: data.metrics, report: data.report, generatedAt: data.generated_at };
}

export async function saveAnalysis(eventId: string, metrics: AnalysisMetrics, report: AnalysisReport): Promise<SavedAnalysis> {
  const supabase = await createClient();
  const generatedAt = new Date().toISOString();
  const { error } = await supabase.from("event_reports").upsert({
    event_id: eventId, metrics, report, generated_at: generatedAt,
  }, { onConflict: "event_id" });
  if (error) throw new Error(`Could not save event report: ${error.message}`);
  return { metrics, report, generatedAt };
}
