"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth/session";
import { canManageAccount, isAccountId, ADMIN_BAN_DURATION } from "@/lib/auth/admin-accounts";
import { deleteAccountData } from "@/lib/auth/account-deletion";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export type AdminAccountState = { error?: string; notice?: string };

async function targetAccount(formData: FormData) {
  const admin = await requireUser("admin");
  const targetId = String(formData.get("accountId") ?? "");
  if (!isAccountId(targetId) || !canManageAccount(admin.id, targetId)) {
    return { admin, targetId, error: "This account cannot be managed." };
  }
  return { admin, targetId, error: undefined };
}

export async function banAccount(_state: AdminAccountState, formData: FormData): Promise<AdminAccountState> {
  const checked = await targetAccount(formData);
  if (checked.error) return { error: checked.error };
  const supabase = await createClient();
  const admin = createAdminClient();
  const { error: profileError } = await supabase
    .from("profiles")
    .update({ is_disabled: true, disabled_at: new Date().toISOString() })
    .eq("id", checked.targetId);
  if (profileError) return { error: "Could not disable the account profile." };
  const { error } = await admin.auth.admin.updateUserById(checked.targetId, { ban_duration: ADMIN_BAN_DURATION });
  if (error) {
    await supabase.from("profiles").update({ is_disabled: false, disabled_at: null }).eq("id", checked.targetId);
    console.error("[admin accounts] Could not ban account:", error.message);
    return { error: "Could not ban this account." };
  }
  revalidatePath("/", "layout");
  return { notice: "Account banned." };
}

export async function unbanAccount(_state: AdminAccountState, formData: FormData): Promise<AdminAccountState> {
  const checked = await targetAccount(formData);
  if (checked.error) return { error: checked.error };
  const supabase = await createClient();
  const admin = createAdminClient();
  const { error } = await admin.auth.admin.updateUserById(checked.targetId, { ban_duration: "none" });
  if (error) {
    console.error("[admin accounts] Could not restore account:", error.message);
    return { error: "Could not restore this account." };
  }
  const { error: profileError } = await supabase
    .from("profiles")
    .update({ is_disabled: false, disabled_at: null })
    .eq("id", checked.targetId);
  if (profileError) return { error: "Account restored in Auth, but the profile status could not be updated." };
  revalidatePath("/", "layout");
  return { notice: "Account restored." };
}

export async function deleteAccount(_state: AdminAccountState, formData: FormData): Promise<AdminAccountState> {
  const checked = await targetAccount(formData);
  if (checked.error) return { error: checked.error };
  if (formData.get("confirmation") !== "DELETE") return { error: "Type DELETE to confirm." };
  const admin = createAdminClient();
  const { data: target, error: targetError } = await admin.auth.admin.getUserById(checked.targetId);
  if (targetError || target.user?.id !== checked.targetId) return { error: "Could not verify that account." };

  const result = await deleteAccountData({
    async list(bucket, ownerId, offset, limit) {
      const { data, error } = await admin.storage.from(bucket).list(ownerId, {
        offset, limit, sortBy: { column: "name", order: "asc" },
      });
      if (error) console.error("[admin accounts] Could not list account files:", error.message);
      return error ? null : (data ?? []);
    },
    async remove(bucket, paths) {
      const { error } = await admin.storage.from(bucket).remove(paths);
      if (error) console.error("[admin accounts] Could not remove account files:", error.message);
      return !error;
    },
    async deleteUser(ownerId) {
      const { error } = await admin.auth.admin.deleteUser(ownerId);
      if (error) console.error("[admin accounts] Could not delete account:", error.message);
      return !error;
    },
  }, checked.targetId);
  if (!result.ok) return { error: "Account deletion failed. Some uploaded files may already have been removed." };
  revalidatePath("/", "layout");
  return { notice: "Account deleted." };
}
