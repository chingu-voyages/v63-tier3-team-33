"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth/session";
import { getEvent } from "@/lib/events/data";
import { saveComparison } from "@/lib/comparison/data";
import { readComparisonForm, validateComparison, type ComparisonErrors, type ComparisonInput } from "@/lib/comparison/rules";

export type ComparisonState = { errors?: ComparisonErrors; message?: string; saved?: ComparisonInput };

export async function submitComparison(id: string, _previous: ComparisonState, form: FormData): Promise<ComparisonState> {
  const user = await requireUser("manager", "admin");
  let event;
  try {
    event = await getEvent(user.id, id);
  } catch {
    console.error("[comparison] Could not load event.");
    return { message: "We couldn't load this event. Please try again." };
  }
  if (!event) return { message: "This event could not be found." };
  const input = readComparisonForm(form);
  const { errors, values } = validateComparison(input, event, new Date());
  if (Object.keys(errors).length) return { errors };
  try {
    await saveComparison(event.id, values);
  } catch (error) {
    console.error("[comparison] Could not save comparison data.", error);
    return { message: "We couldn't save comparison data. Please try again." };
  }
  revalidatePath(`/events/${event.id}`);
  revalidatePath("/events/compare");
  return { saved: input };
}
