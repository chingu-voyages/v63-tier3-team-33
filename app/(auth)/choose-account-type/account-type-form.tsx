"use client";

import { useActionState } from "react";
import { chooseAccountType, type ChooseAccountTypeState } from "../account-type-actions";
import { FormAlert, PrimaryButton } from "../_components/form";
import { AccountTypePicker, Agreements } from "../sign-up/form-parts";

export function AccountTypeForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState<ChooseAccountTypeState, FormData>(chooseAccountType, {});

  return (
    <form action={action} className="space-y-5">
      <FormAlert>{state.error}</FormAlert>
      <input type="hidden" name="next" value={next} />
      <AccountTypePicker defaultValue="" titles={{ manager: "Organizer", guest: "Invitee" }} />
      <Agreements termsError={state.termsError} />
      <PrimaryButton pending={pending} pendingLabel="Saving…">Continue</PrimaryButton>
    </form>
  );
}
