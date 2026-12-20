"use client";

import { useActionState } from "react";
import { signInWithGoogle, type GoogleSignInState } from "../google-actions";
import { FormAlert } from "./form";

export function GoogleButton({ next }: { next?: string }) {
  const [state, action, pending] = useActionState<GoogleSignInState, FormData>(signInWithGoogle, {});

  return (
    <div className="space-y-3">
      <FormAlert>{state.error}</FormAlert>
      <form action={action}>
        {next && <input type="hidden" name="next" value={next} />}
        <button
          type="submit"
          disabled={pending}
          className="flex h-12 w-full items-center justify-center gap-3 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 48 48">
            <path fill="#4285F4" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11c-.5 2.5-1.9 4.7-4.1 6.1v5.1h6.6c3.9-3.6 6.1-8.8 6.1-14.9Z" />
            <path fill="#34A853" d="M24 44.4c5.5 0 10.1-1.8 13.5-4.9l-6.6-5.1c-1.8 1.2-4.1 1.9-6.9 1.9-5.3 0-9.8-3.6-11.4-8.4H5.8v5.3A20.4 20.4 0 0 0 24 44.4Z" />
            <path fill="#FBBC05" d="M12.6 27.9a12.3 12.3 0 0 1 0-7.8v-5.3H5.8a20.4 20.4 0 0 0 0 18.4l6.8-5.3Z" />
            <path fill="#EA4335" d="M24 11.7c3 0 5.7 1 7.8 3l5.8-5.8A19.6 19.6 0 0 0 24 3.6 20.4 20.4 0 0 0 5.8 14.8l6.8 5.3c1.6-4.8 6.1-8.4 11.4-8.4Z" />
          </svg>
          {pending ? "Connecting to Google…" : "Continue with Google"}
        </button>
      </form>
      <div className="flex items-center gap-3 text-xs font-medium text-slate-500">
        <span className="h-px flex-1 bg-slate-200" />
        <span>or continue with email</span>
        <span className="h-px flex-1 bg-slate-200" />
      </div>
    </div>
  );
}
