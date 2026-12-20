"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { changeEmail, saveProfile, type SettingsState } from "./actions";

const inputClass = "mt-2 block w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-primary focus:outline-2 focus:outline-brand-600";
const buttonClass = "rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60";

function Feedback({ error, notice }: { error?: string; notice?: string }) {
  return <>{error && <p role="alert" className="text-sm text-red-700">{error}</p>}{notice && <p role="status" className="text-sm text-green-700">{notice}</p>}</>;
}

export function SettingsForms({ fullName, avatarUrl, email }: { fullName: string; avatarUrl: string | null; email: string }) {
  const [name, setName] = useState(fullName);
  const [avatar, setAvatar] = useState(avatarUrl ?? "");
  const [newEmail, setNewEmail] = useState(email);
  const [profile, profileAction, profilePending] = useActionState(async (previous: SettingsState, formData: FormData) => {
    const result = await saveProfile(previous, formData);
    if (result.avatarUrl !== undefined) setAvatar(result.avatarUrl);
    return result;
  }, {});
  const [emailState, emailAction, emailPending] = useActionState(changeEmail, {});

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-primary">Profile</h2>
        <form action={profileAction} className="mt-4 space-y-4">
          <label className="block text-sm font-medium text-primary">Display name
            <input className={inputClass} name="fullName" value={name} onChange={(event) => setName(event.target.value)} maxLength={100} required />
          </label>
          <label className="block text-sm font-medium text-primary">Avatar URL
            <input className={inputClass} name="avatarUrl" type="url" value={avatar} onChange={(event) => setAvatar(event.target.value)} maxLength={2048} placeholder="https://example.com/avatar.png" />
          </label>
          <label className="block text-sm font-medium text-primary">Upload avatar
            <input className={inputClass} name="avatar" type="file" accept="image/png,image/jpeg" />
          </label>
          <p className="text-sm text-slate-600">Upload a PNG or JPEG up to 2MB, or use an HTTPS image URL. Leave both blank to show your initials.</p>
          <Feedback {...profile} />
          <button className={buttonClass} disabled={profilePending}>{profilePending ? "Saving…" : "Save profile"}</button>
        </form>
      </section>
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-primary">Email address</h2>
        <form action={emailAction} className="mt-4 space-y-4">
          <label className="block text-sm font-medium text-primary">Email
            <input className={inputClass} name="email" type="email" value={newEmail} onChange={(event) => setNewEmail(event.target.value)} autoComplete="email" required />
          </label>
          <p className="text-sm text-slate-600">You may need to confirm the change using both your current and new email addresses.</p>
          <Feedback {...emailState} />
          <button className={buttonClass} disabled={emailPending}>{emailPending ? "Sending…" : "Change email"}</button>
        </form>
      </section>
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-primary">Password</h2>
        <p className="mt-2 text-sm text-slate-600">Verify your email address to set a new password.</p>
        <Link href="/forgot-password" className="mt-4 inline-block text-sm font-semibold text-brand-700 hover:underline">Change password</Link>
      </section>
    </div>
  );
}
