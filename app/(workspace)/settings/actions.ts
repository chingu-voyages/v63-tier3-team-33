"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient as createAdminClient } from "@supabase/supabase-js";
import { requireUser } from "@/lib/auth/session";
import { clearPendingVerification } from "@/lib/auth/pending-verification";
import { deleteAccountData } from "@/lib/auth/account-deletion";
import { authErrorMessage, normaliseEmail, validateEmail } from "@/lib/auth/rules";
import { AVATAR_BUCKET, avatarBytesMatchType, validateAvatar, validateProfile } from "@/lib/auth/profile";
import { createClient } from "@/lib/supabase/server";
import { getSupabaseEnv } from "@/lib/supabase/env";

export type SettingsState = { error?: string; notice?: string; avatarUrl?: string };

export async function saveProfile(_state: SettingsState, formData: FormData): Promise<SettingsState> {
  const user = await requireUser();
  const fullName = String(formData.get("fullName") ?? "").trim();
  const avatarUrl = String(formData.get("avatarUrl") ?? "").trim();
  const uploaded = formData.get("avatar");
  const file = uploaded instanceof File && uploaded.name ? uploaded : null;
  const invalid = validateProfile(fullName, file ? "" : avatarUrl);
  if (invalid) return { error: invalid };
  if (file) {
    const fileError = validateAvatar(file);
    if (fileError) return { error: fileError };
    if (!avatarBytesMatchType(new Uint8Array(await file.arrayBuffer()), file.type)) {
      return { error: "That file is not a valid PNG or JPEG image." };
    }
  }

  const supabase = await createClient();
  const { data: current, error: currentError } = await supabase
    .from("profiles")
    .select("avatar_url, avatar_path")
    .eq("id", user.id)
    .single<{ avatar_url: string | null; avatar_path: string | null }>();
  if (currentError || !current) {
    console.error("Could not load profile for update:", currentError?.message);
    return { error: "Could not load your profile. Please try again." };
  }

  const newPath = file ? `${user.id}/${crypto.randomUUID()}.${file.type === "image/png" ? "png" : "jpg"}` : null;
  const nextUrl = newPath ? supabase.storage.from(AVATAR_BUCKET).getPublicUrl(newPath).data.publicUrl : avatarUrl;
  const urlError = validateProfile(fullName, nextUrl);
  if (urlError) return { error: "Avatar uploads require an HTTPS storage URL." };
  if (file && newPath) {
    const { error } = await supabase.storage.from(AVATAR_BUCKET).upload(newPath, file, {
      contentType: file.type,
      cacheControl: "3600",
      upsert: false,
    });
    if (error) {
      console.error("Could not upload avatar:", error.message);
      return { error: "Could not upload your avatar. Please try again." };
    }
  }

  const nextPath = newPath ?? (nextUrl === current.avatar_url ? current.avatar_path : null);
  const { data: saved, error } = await supabase.rpc("save_own_profile", {
    display_name: fullName,
    picture_url: nextUrl || null,
    picture_path: nextPath,
    expected_url: current.avatar_url,
    expected_path: current.avatar_path,
  });
  if (error || !saved) {
    console.error("Could not update profile:", error?.message ?? "Profile changed concurrently");
    if (newPath) {
      const { error: cleanupError } = await supabase.storage.from(AVATAR_BUCKET).remove([newPath]);
      if (cleanupError) {
        console.error("Could not remove unused avatar:", cleanupError.message);
        return { error: "Your profile was not saved and the uploaded image could not be removed. Please contact support." };
      }
    }
    return { error: "Could not save your profile. It may have changed elsewhere; refresh and try again." };
  }
  let notice = "Profile saved.";
  if (current.avatar_path && current.avatar_path !== nextPath) {
    const { error: cleanupError } = await supabase.storage.from(AVATAR_BUCKET).remove([current.avatar_path]);
    if (cleanupError) {
      console.error("Could not remove previous avatar:", cleanupError.message);
      notice = "Profile saved, but the previous uploaded avatar could not be removed. Please contact support.";
    }
  }
  revalidatePath("/", "layout");
  return { notice, avatarUrl: nextUrl };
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

export async function disableAccount(_state: SettingsState, formData: FormData): Promise<SettingsState> {
  await requireUser();
  if (formData.get("confirmation") !== "DISABLE") return { error: "Type DISABLE to confirm." };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("disable_own_account");
  if (error || data !== true) {
    console.error("Could not disable account:", error?.message ?? "Account was not active");
    return { error: "Could not disable your account. Please try again." };
  }
  const { error: signOutError } = await supabase.auth.signOut({ scope: "global" });
  if (signOutError) console.error("Could not revoke all sessions:", signOutError.message);
  await clearPendingVerification();
  redirect(signOutError ? "/sign-in?disabled=partial" : "/sign-in?disabled=1");
}

export async function deleteAccount(_state: SettingsState, formData: FormData): Promise<SettingsState> {
  const user = await requireUser();
  if (formData.get("confirmation") !== "DELETE") return { error: "Type DELETE to confirm." };
  const supabase = await createClient();
  const { data: current, error: userError } = await supabase.auth.getUser();
  if (userError || current.user?.id !== user.id) return { error: "Could not verify your account. Please sign in again." };
  const { data: recent, error: recentError } = await supabase.rpc("account_recently_authenticated");
  if (recentError) {
    console.error("Could not check recent authentication:", recentError.message);
    return { error: "Could not verify your session. Please try again." };
  }
  if (recent !== true) return { error: "Sign out and sign in again before deleting your account." };
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!secret) return { error: "Account deletion is not configured. Please contact support." };
  const admin = createAdminClient(getSupabaseEnv().url, secret, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data: adminUser, error: adminError } = await admin.auth.admin.getUserById(user.id);
  if (adminError || adminUser.user?.id !== user.id) {
    console.error("Could not verify account deletion configuration:", adminError?.message ?? "User not found");
    return { error: "Account deletion is unavailable. Please contact support." };
  }
  const result = await deleteAccountData({
    async list(bucket, ownerId, offset, limit) {
      const { data, error } = await supabase.storage.from(bucket).list(ownerId, {
        offset, limit, sortBy: { column: "name", order: "asc" },
      });
      if (error) console.error("Could not list account files:", error.message);
      return error ? null : data;
    },
    async remove(bucket, paths) {
      const { error } = await supabase.storage.from(bucket).remove(paths);
      if (error) console.error("Could not remove account files:", error.message);
      return !error;
    },
    async deleteUser(ownerId) {
      const { data: verified, error: verifyError } = await supabase.auth.getUser();
      const { data: stillRecent, error: checkError } = await supabase.rpc("account_recently_authenticated");
      if (verifyError || checkError || verified.user?.id !== ownerId || stillRecent !== true) {
        console.error("Could not reverify account before deletion:", verifyError?.message ?? checkError?.message ?? "Session expired");
        return false;
      }
      const { error } = await admin.auth.admin.deleteUser(ownerId);
      if (error) console.error("Could not delete account:", error.message);
      return !error;
    },
  }, user.id);
  if (!result.ok) {
    return { error: result.reason === "list" || result.reason === "folder"
      ? "Could not safely list all account files. Please contact support."
      : "Account deletion failed. Some uploaded files may already have been removed; please contact support." };
  }
  const { error: signOutError } = await supabase.auth.signOut({ scope: "local" });
  if (signOutError) console.error("Could not clear deleted account session:", signOutError.message);
  await clearPendingVerification();
  redirect("/sign-in?deleted=1");
}
