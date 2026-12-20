"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth/session";
import { authErrorMessage, normaliseEmail, validateEmail } from "@/lib/auth/rules";
import { validateProfile } from "@/lib/auth/profile";
import { createClient } from "@/lib/supabase/server";

export type SettingsState = { error?: string; notice?: string };

export async function saveProfile(_state: SettingsState, formData: FormData): Promise<SettingsState> {
  await requireUser();
  const fullName = String(formData.get("fullName") ?? "").trim();
  const avatarUrl = String(formData.get("avatarUrl") ?? "").trim();
  const invalid = validateProfile(fullName, avatarUrl);
  if (invalid) return { error: invalid };

  const supabase = await createClient();
  const { error } = await supabase.rpc("update_own_profile", {
    display_name: fullName,
    picture_url: avatarUrl || null,
  });
  if (error) {
    console.error("Could not update profile:", error.message);
    return { error: "Could not save your profile. Please try again." };
  }
  revalidatePath("/", "layout");
  return { notice: "Profile saved." };
}

export async function changeEmail(_state: SettingsState, formData: FormData): Promise<SettingsState> {
  await requireUser();
  const email = normaliseEmail(String(formData.get("email") ?? ""));
  const invalid = validateEmail(email);
  if (invalid) return { error: invalid };

  const supabase = await createClient();
  const { data: current, error: currentError } = await supabase.auth.getUser();
  if (currentError || !current.user) return { error: "Could not verify your account. Please sign in again." };
  if (current.user.email?.toLowerCase() === email) return { error: "Enter a different email address." };
  const { error } = await supabase.auth.updateUser({ email });
  if (error) return { error: authErrorMessage(error) };
  return { notice: "Check your email for confirmation instructions. Your current email stays in use until the change is confirmed." };
}
