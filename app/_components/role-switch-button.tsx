"use client";

import { useActionState } from "react";
import { switchRole, type SwitchRoleState } from "@/app/(workspace)/role-actions";
import type { SelfServiceRole } from "@/lib/auth/rules";

const LABELS: Record<SelfServiceRole, { idle: string; busy: string }> = {
  guest: { idle: "Switch to guest view", busy: "Switching…" },
  manager: { idle: "Switch to organizer view", busy: "Switching…" },
};

export function RoleSwitchButton({ target, firstTime }: { target: SelfServiceRole; firstTime: boolean }) {
  const [state, action, pending] = useActionState<SwitchRoleState, FormData>(switchRole, {});
  const label = target === "manager" && firstTime ? "Become an organizer" : LABELS[target].idle;

  return (
    <form action={action}>
      <input type="hidden" name="target" value={target} />
      <button
        type="submit"
        disabled={pending}
        className="block w-full rounded-lg px-2 py-2 text-left text-sm text-primary hover:bg-slate-50 disabled:cursor-wait disabled:opacity-60"
      >
        {pending ? LABELS[target].busy : label}
      </button>
      {state.message && <p role="alert" className="px-2 pb-1 text-xs text-red-700">{state.message}</p>}
    </form>
  );
}
