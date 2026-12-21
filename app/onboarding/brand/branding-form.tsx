"use client";

import { useActionState, useEffect, useState, useTransition, type FormEvent } from "react";
import { FieldError, FormAlert } from "@/app/(auth)/_components/form";
import { ChevronDownIcon } from "@/app/(auth)/_components/icons";
import {
  BRAND_FONTS,
  BRAND_NAME_MAX_LENGTH,
  isBrandFont,
  type BrandingInput,
} from "@/lib/onboarding/branding-rules";
import { Label, controlClass, describedBy } from "../_components/form-controls";
import { StepNav } from "../_components/step-nav";
import { submitBranding, type BrandingState } from "./actions";
import { BrandPreview } from "./brand-preview";
import { ColorField } from "./color-field";
import { BRAND_FONT_FAMILIES } from "./fonts";
import { LogoUpload } from "./logo-upload";
import { localizeSpelling, type Spelling } from "@/lib/locale/rules";

type Props = { defaults: BrandingInput & { logoUrl: string | null }; spelling: Spelling };

export function BrandingForm({ defaults, spelling }: Props) {
  const [state, formAction, pending] = useActionState<BrandingState, FormData>(submitBranding, {});
  const [, startTransition] = useTransition();
  const { errors = {} } = state;

  const [brandName, setBrandName] = useState(defaults.brandName);
  const [primary, setPrimary] = useState(defaults.primaryColor);
  const [secondary, setSecondary] = useState(defaults.secondaryColor);
  const [font, setFont] = useState(defaults.font);
  const [logoUrl, setLogoUrl] = useState(defaults.logoUrl);

  useEffect(() => {
    return () => {
      if (logoUrl?.startsWith("blob:")) URL.revokeObjectURL(logoUrl);
    };
  }, [logoUrl]);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    // Not <form action>: React resets the form after an action, which would drop the chosen logo file.
    startTransition(() => formAction(formData));
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      <FormAlert>{state.message}</FormAlert>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
        <div className="space-y-5">
          <LogoUpload logoUrl={logoUrl} onLogoUrlChange={setLogoUrl} error={errors.logo} />

          <div>
            <Label htmlFor="brand-name" required>
              Brand Name
            </Label>
            <div className="relative">
              <input
                id="brand-name"
                name="brandName"
                type="text"
                required
                maxLength={BRAND_NAME_MAX_LENGTH}
                placeholder="e.g. Acme Events"
                value={brandName}
                onChange={(event) => setBrandName(event.target.value)}
                aria-invalid={errors.brandName ? true : undefined}
                aria-describedby={describedBy("brand-name-count", errors.brandName && "brand-name-error")}
                className={`${controlClass} h-11 pr-16 pl-4`}
              />
              <span id="brand-name-count" className="absolute top-1/2 right-4 -translate-y-1/2 text-xs text-slate-600">
                {brandName.length}/{BRAND_NAME_MAX_LENGTH}
              </span>
            </div>
            <FieldError id="brand-name-error">{errors.brandName}</FieldError>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <ColorField
              id="brand-primary"
              name="primaryColor"
              label="Primary Color"
              color={primary}
              onColorChange={setPrimary}
              error={errors.primaryColor}
            />
            <ColorField
              id="brand-secondary"
              name="secondaryColor"
              label="Secondary Color"
              color={secondary}
              onColorChange={setSecondary}
              error={errors.secondaryColor}
            />
          </div>

          <div>
            <Label htmlFor="brand-font" required>
              Font Style
            </Label>
            <div className="relative">
              <span aria-hidden="true" className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-xs font-bold text-slate-600">
                AA
              </span>
              <select
                id="brand-font"
                name="font"
                required
                value={font}
                onChange={(event) => setFont(event.target.value)}
                aria-invalid={errors.font ? true : undefined}
                aria-describedby={describedBy(errors.font && "brand-font-error")}
                className={`${controlClass} h-11 appearance-none pr-10 pl-11`}
              >
                {BRAND_FONTS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <ChevronDownIcon className="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 text-slate-500" />
            </div>
            <FieldError id="brand-font-error">{errors.font}</FieldError>
          </div>
        </div>

        <div className="lg:sticky lg:top-6 lg:self-start">
          <BrandPreview
            brandName={brandName.trim()}
            logoUrl={logoUrl}
            primary={primary}
            secondary={secondary}
            fontFamily={BRAND_FONT_FAMILIES[isBrandFont(font) ? font : "inter"]}
          />
        </div>
      </div>

      <StepNav
        backHref="/onboarding/organisation"
        backLabel={localizeSpelling("Back to Organisation", spelling)}
        nextLabel="Next: Event Settings"
        pending={pending}
      />
    </form>
  );
}
