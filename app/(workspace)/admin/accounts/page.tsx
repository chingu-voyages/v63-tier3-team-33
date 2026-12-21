import { Suspense } from "react";
import { WorkspaceHeader } from "@/app/_components/workspace-header";
import { AccountsSkeleton } from "@/app/(workspace)/_components/page-skeletons";
import { requireUser } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { mergeAdminAccounts, type AdminProfile } from "@/lib/auth/admin-accounts";
import { AdminAccountTable } from "./account-table";

export const metadata = { title: "Account management" };

export default function AccountsPage() {
  return <Suspense fallback={<AccountsSkeleton />}><Content /></Suspense>;
}

async function Content() {
  const user = await requireUser("admin");
  const supabase = await createClient();
  const admin = createAdminClient();
  const { data: profileData, error: profileError } = await supabase
    .from("profiles")
    .select("id, full_name, role, is_disabled, disabled_at")
    .order("full_name")
    .returns<AdminProfile[]>();
  if (profileError) throw new Error("Could not load profiles.");

  const authUsers = [];
  for (let page = 1; ; page += 1) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 100 });
    if (error) throw new Error("Could not load accounts.");
    authUsers.push(...(data?.users ?? []));
    if (!data?.users || data.users.length < 100) break;
  }

  const accounts = mergeAdminAccounts(
    authUsers.map((account) => ({
      id: account.id,
      email: account.email,
      email_confirmed_at: account.email_confirmed_at,
      banned_until: account.banned_until,
    })),
    profileData ?? [],
  );
  return (
    <>
      <WorkspaceHeader fullName={user.fullName} />
      <main className="mx-auto w-full max-w-6xl space-y-6 px-4 py-8 md:px-8">
        <div>
          <h1 className="text-2xl font-bold text-primary">Account management</h1>
          <p className="mt-1 text-sm text-slate-600">Ban, restore, or delete user accounts. The owner&apos;s account cannot be managed from this page.</p>
        </div>
        <AdminAccountTable accounts={accounts} currentUserId={user.id} />
      </main>
    </>
  );
}
