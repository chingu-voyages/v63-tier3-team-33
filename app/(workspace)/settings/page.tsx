import { Suspense } from "react";
import { WorkspaceHeader } from "@/app/_components/workspace-header";
import { SettingsSkeleton } from "@/app/(workspace)/_components/page-skeletons";
import { requireUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { getRequestLocale } from "@/lib/locale/request";
import { SettingsForms } from "./settings-forms";

export const metadata = { title: "Profile & settings" };

export default function SettingsPage() {
  return <Suspense fallback={<SettingsSkeleton />}><Content /></Suspense>;
}

async function Content() {
  const user = await requireUser();
  const supabase = await createClient();
  const [{ data, error }, { spelling }] = await Promise.all([supabase.auth.getUser(), getRequestLocale()]);
  if (error || !data.user?.email) throw new Error("Could not load your account email.");

  return (
    <>
      <WorkspaceHeader fullName={user.fullName} />
      <main className="mx-auto w-full max-w-3xl space-y-6 px-4 py-8 md:px-8">
        <div><h2 className="text-2xl font-bold text-primary">Profile &amp; settings</h2><p className="mt-1 text-sm text-slate-600">Manage your account details.</p></div>
        <SettingsForms fullName={user.fullName} avatarUrl={user.avatarUrl} email={data.user.email} spelling={spelling} />
      </main>
    </>
  );
}
