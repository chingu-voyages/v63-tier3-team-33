"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { hasErrors } from "@/lib/auth/rules";
import { saveOrganisation } from "@/lib/onboarding/data";
import {
  ONBOARDING_STEPS,
  ORGANISATION_MESSAGES,
  readOrganisationForm,
  validateOrganisation,
  type OrganisationErrors,
  type OrganisationInput,
} from "@/lib/onboarding/rules";

export type OrganisationSetupState = {
  errors?: OrganisationErrors;
  message?: string;
  values?: OrganisationInput;
};

export async function submitOrganisation(
  _prev: OrganisationSetupState,
  formData: FormData,
): Promise<OrganisationSetupState> {
  const user = await requireUser("manager", "admin");

  const values = readOrganisationForm(formData);
  const errors = validateOrganisation(values);
  if (hasErrors(errors)) return { errors, values };

  const saved = await saveOrganisation(user.id, values);
  if (!saved.ok) return { message: ORGANISATION_MESSAGES.saveFailed, values };

  redirect(ONBOARDING_STEPS[1].path);
}
