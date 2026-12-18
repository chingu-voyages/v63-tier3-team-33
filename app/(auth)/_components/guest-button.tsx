"use client";

import { useActionState } from "react";
import { continueAsGuest, type GuestState } from "../sign-in-actions";
import { FormAlert } from "./form";

export function GuestButton({ className = "", fullWidth = false }: { className?: string; fullWidth?: boolean }) {
  const [state, formAction, pending] = useActionState<GuestState, FormData>(continueAsGuest, {});
  return (
    <form action={formAction} className={`w-full space-y-2 ${fullWidth ? "" : "sm:w-auto"}`}>
      <FormAlert>{state.message}</FormAlert>
      <button
        type="submit"
        disabled={pending}
        className={`w-full font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 disabled:cursor-wait disabled:opacity-70 ${className}`}
      >
        {pending ? "Setting up your sample workspace…" : "Try as guest"}
      </button>
    </form>
  );
}
