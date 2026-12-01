"use client";

import Link from "next/link";
import { useActionState, useState, type ReactNode } from "react";
import { submitOrganisation, type OrganisationSetupState } from "./actions";
import { FieldError, FormAlert } from "@/app/(auth)/_components/form";
import { ArrowLeftIcon, ArrowRightIcon, BuildingIcon, ChevronDownIcon, LinkIcon } from "@/app/(auth)/_components/icons";
import {
  ABOUT_MAX_LENGTH,
  ORGANISATION_NAME_MAX_LENGTH,
  ORGANISATION_TYPES,
  type OrganisationInput,
} from "@/lib/onboarding/rules";

const controlClass =
  "block w-full rounded-xl border border-slate-200 bg-white text-sm text-slate-900 shadow-xs transition-colors " +
  "placeholder:text-slate-400 focus:border-brand-600 focus:outline-none focus:ring-4 focus:ring-brand-600/15 " +
  "aria-invalid:border-red-400 aria-invalid:focus:ring-red-500/15";

function Label({ htmlFor, required, children }: { htmlFor: string; required?: boolean; children: ReactNode }) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-semibold text-slate-800">
      {children}
      {required ? (
        <span aria-hidden="true" className="text-red-500">
          {" "}
          *
        </span>
      ) : (
        <span className="font-normal text-slate-400"> (Optional)</span>
      )}
    </label>
  );
}

function describedBy(...ids: (string | false | undefined)[]) {
  return ids.filter(Boolean).join(" ") || undefined;
}

export function OrganisationForm({ saved }: { saved: OrganisationInput | null }) {
  const [state, formAction, pending] = useActionState<OrganisationSetupState, FormData>(submitOrganisation, {
    values: saved ?? undefined,
  });
  const { errors = {}, values } = state;
  const [aboutLength, setAboutLength] = useState(values?.about.length ?? 0);

  return (
    // `key` remounts the form after each submit so defaultValues pick up the echoed values.
    <form key={JSON.stringify(values)} action={formAction} noValidate className="space-y-5">
      <FormAlert>{state.message}</FormAlert>

      <div>
        <Label htmlFor="org-name" required>
          Organisation Name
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
          Organisation Type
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
              Select your organisation type
            </option>
            {ORGANISATION_TYPES.map((type) => (
              <option key={type.value} value={type.value}>
                {type.label}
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
        <Label htmlFor="org-about">About Your Organisation</Label>
        <textarea
          id="org-about"
          name="about"
          rows={4}
          maxLength={ABOUT_MAX_LENGTH}
          placeholder="Tell us a bit about your organisation..."
          defaultValue={values?.about}
          onChange={(event) => setAboutLength(event.target.value.length)}
          aria-invalid={errors.about ? true : undefined}
          aria-describedby={describedBy("org-about-count", errors.about && "org-about-error")}
          className={`${controlClass} resize-y px-4 py-3`}
        />
        <div className="mt-1 flex justify-between gap-4">
          <FieldError id="org-about-error">{errors.about}</FieldError>
          <p id="org-about-count" className="ml-auto text-xs text-slate-400">
            {aboutLength}/{ABOUT_MAX_LENGTH}
          </p>
        </div>
      </div>

      <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-6 sm:flex-row sm:items-center sm:justify-between">
        <Link
          href="/dashboard"
          className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border-2 border-brand-600 px-5 text-sm font-semibold text-brand-700 transition-colors hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
        >
          <ArrowLeftIcon />
          Back to Dashboard
        </Link>
        <button
          type="submit"
          disabled={pending}
          className="group inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-brand-600 px-5 text-sm font-semibold text-white shadow-[0_10px_15px_-3px_rgb(124_58_237/0.3),0_4px_6px_-4px_rgb(124_58_237/0.3)] transition hover:bg-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pending ? "Saving…" : "Next: Customize Your Brand"}
          {!pending && <ArrowRightIcon className="size-4 transition-transform group-hover:translate-x-0.5" />}
        </button>
      </div>
    </form>
  );
}
