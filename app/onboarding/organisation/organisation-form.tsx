"use client";

import { useActionState, useState } from "react";
import { submitOrganisation, type OrganisationSetupState } from "./actions";
import { FieldError, FormAlert } from "@/app/(auth)/_components/form";
import { BuildingIcon, ChevronDownIcon, LinkIcon } from "@/app/(auth)/_components/icons";
import { Label, controlClass, describedBy } from "../_components/form-controls";
import { StepNav } from "../_components/step-nav";
import {
  ABOUT_MAX_LENGTH,
  ORGANISATION_NAME_MAX_LENGTH,
  ORGANISATION_TYPES,
  type OrganisationInput,
} from "@/lib/onboarding/rules";
import { localizeMessages, localizeSpelling, type Spelling } from "@/lib/locale/rules";

export function OrganisationForm({ saved, spelling }: { saved: OrganisationInput | null; spelling: Spelling }) {
  const [state, formAction, pending] = useActionState<OrganisationSetupState, FormData>(submitOrganisation, {
    values: saved ?? undefined,
  });
  const { values } = state;
  const errors = localizeMessages(state.errors ?? {}, spelling);
  const message = state.message && localizeSpelling(state.message, spelling);
  const t = (text: string) => localizeSpelling(text, spelling);
  const [aboutLength, setAboutLength] = useState(values?.about.length ?? 0);

  return (
    // `key` remounts the form after each submit so defaultValues pick up the echoed values.
    <form key={JSON.stringify(values)} action={formAction} noValidate className="space-y-5">
      <FormAlert>{message}</FormAlert>

      <div>
        <Label htmlFor="org-name" required>
          {t("Organisation Name")}
        </Label>
        <input
          id="org-name"
          name="name"
          type="text"
          required
          maxLength={ORGANISATION_NAME_MAX_LENGTH}
          autoComplete="organization"
          placeholder="e.g. Acme Events Group"
          defaultValue={values?.name}
          aria-invalid={errors.name ? true : undefined}
          aria-describedby={describedBy(errors.name && "org-name-error")}
          className={`${controlClass} h-11 px-4`}
        />
        <FieldError id="org-name-error">{errors.name}</FieldError>
      </div>

      <div>
        <Label htmlFor="org-type" required>
          {t("Organisation Type")}
        </Label>
        <div className="relative">
          <BuildingIcon className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-brand-600" />
          <select
            id="org-type"
            name="type"
            required
            defaultValue={values?.type ?? ""}
            aria-invalid={errors.type ? true : undefined}
            aria-describedby={describedBy(errors.type && "org-type-error")}
            className={`${controlClass} h-11 appearance-none pr-10 pl-11`}
          >
            <option value="" disabled>
              {t("Select your organisation type")}
            </option>
            {ORGANISATION_TYPES.map((type) => (
              <option key={type.value} value={type.value}>
                {t(type.label)}
              </option>
            ))}
          </select>
          <ChevronDownIcon className="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 text-slate-500" />
        </div>
        <FieldError id="org-type-error">{errors.type}</FieldError>
      </div>

      <div>
        <Label htmlFor="org-website">Website</Label>
        <div className="relative">
          <LinkIcon className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-slate-400" />
          <input
            id="org-website"
            name="website"
            type="url"
            inputMode="url"
            autoComplete="url"
            placeholder="https://www.yourorganization.com"
            defaultValue={values?.website}
            aria-invalid={errors.website ? true : undefined}
            aria-describedby={describedBy(errors.website && "org-website-error")}
            className={`${controlClass} h-11 pr-4 pl-11`}
          />
        </div>
        <FieldError id="org-website-error">{errors.website}</FieldError>
      </div>

      <div>
        <Label htmlFor="org-about">{t("About Your Organisation")}</Label>
        <textarea
          id="org-about"
          name="about"
          rows={4}
          maxLength={ABOUT_MAX_LENGTH}
          placeholder={t("Tell us a bit about your organisation...")}
          defaultValue={values?.about}
          onChange={(event) => setAboutLength(event.target.value.length)}
          aria-invalid={errors.about ? true : undefined}
          aria-describedby={describedBy("org-about-count", errors.about && "org-about-error")}
          className={`${controlClass} resize-y px-4 py-3`}
        />
        <div className="mt-1 flex justify-between gap-4">
          <FieldError id="org-about-error">{errors.about}</FieldError>
          <p id="org-about-count" className="ml-auto text-xs text-slate-600">
            {aboutLength}/{ABOUT_MAX_LENGTH}
          </p>
        </div>
      </div>

      <StepNav
        backHref="/dashboard"
        backLabel="Back to Dashboard"
        nextLabel="Next: Customize Your Brand"
        pending={pending}
      />
    </form>
  );
}
