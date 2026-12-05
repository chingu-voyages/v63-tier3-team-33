"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { hasErrors } from "@/lib/auth/rules";
import { saveBranding } from "@/lib/onboarding/data";
import { ONBOARDING_STEPS } from "@/lib/onboarding/rules";
import {
  BRANDING_MESSAGES,
  readBrandingForm,
  readLogoUpload,
  validateBranding,
  type BrandingErrors,
  type BrandingInput,
} from "@/lib/onboarding/branding-rules";

export type BrandingState = {
  errors?: BrandingErrors;
  message?: string;
  values?: BrandingInput;
};

export async function submitBranding(_prev: BrandingState, formData: FormData): Promise<BrandingState> {
  const user = await requireUser("manager", "admin");

  const values = readBrandingForm(formData);
  const logo = readLogoUpload(formData);
  const errors = validateBranding(values, logo);
  if (hasErrors(errors)) return { errors, values };

  const saved = await saveBranding(user.id, values, logo);
  if (!saved.ok) return { message: BRANDING_MESSAGES.saveFailed, values };

  redirect(ONBOARDING_STEPS[2].path);
}
