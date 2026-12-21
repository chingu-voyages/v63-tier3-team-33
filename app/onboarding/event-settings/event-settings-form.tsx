"use client";

import { useActionState, useId, useState, type ReactNode } from "react";
import { useBrowserLocale, useBrowserTimeZone } from "@/lib/locale/browser";
import { defaultCurrency } from "@/lib/locale/rules";
import { FieldError, FormAlert } from "@/app/(auth)/_components/form";
import {
  BellIcon,
  ChartIcon,
  CheckIcon,
  ChevronDownIcon,
  ClockIcon,
  LightbulbIcon,
  QrCodeIcon,
  ShieldCheckIcon,
  TagIcon,
} from "@/app/(auth)/_components/icons";
import {
  CURRENCIES,
  DEFAULT_EVENT_SETTINGS,
  EVENT_CATEGORIES,
  REGISTRATION_MODES,
  SMS_AVAILABLE,
  isValidTimeZone,
  timeZoneOptions,
  type EventSettingsErrors,
  type EventSettingsInput,
} from "@/lib/onboarding/event-settings-rules";
import { Label, controlClass, describedBy } from "../_components/form-controls";
import { StepNav } from "../_components/step-nav";
import { submitEventSettings, type EventSettingsState } from "./actions";

/**
 * New organizers start from defaults that fit where they are: the browser's
 * timezone, and the currency for their locale (see defaultCurrency). The server
 * passes the request's locale so the first render already has the right
 * currency; the browser's own timezone and language refine it after hydration.
 */
function localDefaults(locale: string | undefined, timezone: string | null): EventSettingsInput {
  const zone = timezone && isValidTimeZone(timezone) ? timezone : DEFAULT_EVENT_SETTINGS.timezone;
  return { ...DEFAULT_EVENT_SETTINGS, timezone: zone, currency: defaultCurrency({ locale, timeZone: timezone }) };
}

type FieldsProps = { values: EventSettingsInput; errors: EventSettingsErrors };

export function EventSettingsForm({ saved, locale }: { saved: EventSettingsInput | null; locale?: string }) {
  const [state, formAction, pending] = useActionState<EventSettingsState, FormData>(submitEventSettings, {
    values: saved ?? undefined,
  });
  const detectedTimeZone = useBrowserTimeZone();
  const browserLocale = useBrowserLocale();
  const { errors = {} } = state;
  const values = state.values ?? localDefaults(browserLocale ?? locale, detectedTimeZone);

  return (
    // `key` remounts the form so defaultValues pick up echoed or detected values.
    <form key={JSON.stringify(values)} action={formAction} noValidate className="space-y-6">
      <FormAlert>{state.message}</FormAlert>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        <div className="space-y-7">
          <CategoryFields values={values} errors={errors} />
          <CurrencyFields values={values} errors={errors} />
          <TimezoneField values={values} errors={errors} />
          <NotificationFields values={values} />
        </div>

        <div className="space-y-4">
          <SettingCard>
            <Section
              icon={<ShieldCheckIcon />}
              title="Registration Preferences"
              subtitle="Configure how attendees register for your events."
            >
              <div className="space-y-1">
                {REGISTRATION_MODES.map((mode) => (
                  <label key={mode.value} className="flex cursor-pointer items-start gap-3 rounded-xl p-2 hover:bg-white">
                    <input
                      type="radio"
                      name="registration"
                      value={mode.value}
                      defaultChecked={values.registration === mode.value}
                      className="mt-0.5 size-4 accent-brand-600"
                    />
                    <span>
                      <span className="block text-sm font-semibold text-slate-800">{mode.label}</span>
                      <span className="block text-xs text-slate-500">{mode.description}</span>
                    </span>
                  </label>
                ))}
              </div>
              <FieldError>{errors.registration}</FieldError>
            </Section>
          </SettingCard>

          <SettingCard>
            <Section icon={<QrCodeIcon />} title="Check-in Settings" subtitle="Choose your check-in method.">
              <Switch
                name="qrCheckIn"
                label="Enable QR Code Check-in"
                description="Allow attendees to check in using QR codes."
                defaultChecked={values.qrCheckIn}
              />
            </Section>
          </SettingCard>

          <SettingCard>
            <Section icon={<ChartIcon />} title="Analytics Settings" subtitle="Track additional event data (optional).">
              <Switch
                name="trackSources"
                label="Track Promotional Sources"
                description="Know where your attendees come from."
                defaultChecked={values.trackSources}
              />
            </Section>
          </SettingCard>

          <div className="flex gap-3 rounded-2xl border border-brand-200 bg-brand-50 p-4">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-white text-brand-600">
              <LightbulbIcon />
            </span>
            <div>
              <p className="text-xs font-bold tracking-wider text-brand-700 uppercase">Pro tip</p>
              <p className="text-sm text-slate-600">You can always change these settings later in your account settings.</p>
            </div>
          </div>
        </div>
      </div>

      <StepNav
        backHref="/onboarding/brand"
        backLabel="Back to Brand Customization"
        nextLabel="Complete Setup"
        nextIcon={<CheckIcon className="size-4" strokeWidth={2.5} />}
        pending={pending}
      />
    </form>
  );
}

function CategoryFields({ values, errors }: FieldsProps) {
  return (
    <Section
      icon={<TagIcon />}
      title="Default Event Categories"
      subtitle="Select categories that best fit your events."
      errorId={errors.categories && "categories-error"}
    >
      <div className="flex flex-wrap gap-2">
        {EVENT_CATEGORIES.map((category) => (
          <label
            key={category.value}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-1.5 text-sm font-medium text-slate-700 transition-colors hover:border-brand-300 has-checked:border-brand-600 has-checked:bg-brand-600 has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand-600"
          >
            <input
              type="checkbox"
              name="categories"
              value={category.value}
              defaultChecked={values.categories.includes(category.value)}
              className="peer sr-only"
            />
            <CheckIcon className="hidden size-3.5 peer-checked:block" strokeWidth={3} />
            {category.label}
          </label>
        ))}
      </div>
      <FieldError id="categories-error">{errors.categories}</FieldError>
    </Section>
  );
}

function CurrencyFields({ values, errors }: FieldsProps) {
  const [currency, setCurrency] = useState(values.currency);
  const symbol = CURRENCIES.find((option) => option.code === currency)?.symbol ?? "";

  return (
    <Section
      icon={<span className="text-sm font-bold">{symbol || "$"}</span>}
      title="Currency & Ticket Settings"
      subtitle="Set your default currency and ticket options."
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="currency" required>
            Currency
          </Label>
          <div className="relative">
            <select
              id="currency"
              name="currency"
              required
              value={currency}
              onChange={(event) => setCurrency(event.target.value)}
              aria-invalid={errors.currency ? true : undefined}
              aria-describedby={describedBy(errors.currency && "currency-error")}
              className={`${controlClass} h-11 appearance-none pr-10 pl-4`}
            >
              {CURRENCIES.map((option) => (
                <option key={option.code} value={option.code}>
                  {option.symbol} {option.label} ({option.code})
                </option>
              ))}
            </select>
            <ChevronDownIcon className="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 text-slate-500" />
          </div>
          <FieldError id="currency-error">{errors.currency}</FieldError>
        </div>

        <div>
          <Label htmlFor="ticket-price">Default Ticket Price</Label>
          <div className="relative">
            <span aria-hidden="true" className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-sm text-slate-500">
              {symbol}
            </span>
            <input
              id="ticket-price"
              name="defaultTicketPrice"
              type="text"
              inputMode="decimal"
              placeholder="0.00"
              defaultValue={values.defaultTicketPrice}
              aria-invalid={errors.defaultTicketPrice ? true : undefined}
              aria-describedby={describedBy(errors.defaultTicketPrice && "ticket-price-error")}
              style={{ paddingLeft: `calc(1.5rem + ${symbol.length}ch)` }}
              className={`${controlClass} h-11 pr-4`}
            />
          </div>
          <FieldError id="ticket-price-error">{errors.defaultTicketPrice}</FieldError>
        </div>
      </div>
    </Section>
  );
}

function TimezoneField({ values, errors }: FieldsProps) {
  return (
    <Section icon={<ClockIcon />} title="Timezone" subtitle="Select your preferred timezone.">
      <Label htmlFor="timezone" required>
        Timezone
      </Label>
      <div className="relative">
        <select
          id="timezone"
          name="timezone"
          required
          defaultValue={values.timezone}
          aria-invalid={errors.timezone ? true : undefined}
          aria-describedby={describedBy(errors.timezone && "timezone-error")}
          className={`${controlClass} h-11 appearance-none pr-10 pl-4`}
        >
          {timeZoneOptions(values.timezone, new Date()).map((zone) => (
            <option key={zone.value} value={zone.value}>
              {zone.label}
            </option>
          ))}
        </select>
        <ChevronDownIcon className="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 text-slate-500" />
      </div>
      <FieldError id="timezone-error">{errors.timezone}</FieldError>
    </Section>
  );
}

function NotificationFields({ values }: { values: EventSettingsInput }) {
  return (
    <Section icon={<BellIcon />} title="Notifications" subtitle="Choose how you want to receive updates.">
      <div className="flex flex-wrap gap-x-6 gap-y-3">
        <Checkbox name="emailNotifications" label="Email Notifications" defaultChecked={values.emailNotifications} />
        <Checkbox name="eventReminders" label="Event Reminders" defaultChecked={values.eventReminders} />
        <div className="basis-full">
          <Checkbox
            name="smsNotifications"
            label="SMS Notifications"
            defaultChecked={values.smsNotifications}
            disabled={!SMS_AVAILABLE}
            hint={SMS_AVAILABLE ? undefined : "Available once SMS is set up."}
          />
        </div>
      </div>
    </Section>
  );
}

type SectionProps = { icon: ReactNode; title: string; subtitle: string; errorId?: string | false; children: ReactNode };

function Section({ icon, title, subtitle, errorId, children }: SectionProps) {
  const id = useId();
  return (
    <div role="group" aria-labelledby={`${id}-title`} aria-describedby={describedBy(`${id}-subtitle`, errorId)}>
      <div className="mb-3 flex items-start gap-3">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-brand-100 bg-brand-50 text-brand-600">
          {icon}
        </span>
        <div>
          <h2 id={`${id}-title`} className="text-sm font-semibold text-slate-900">
            {title}
          </h2>
          <p id={`${id}-subtitle`} className="text-xs text-slate-500">
            {subtitle}
          </p>
        </div>
      </div>
      {children}
    </div>
  );
}

function SettingCard({ children }: { children: ReactNode }) {
  return <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-5">{children}</div>;
}

type CheckboxProps = { name: string; label: string; defaultChecked: boolean; disabled?: boolean; hint?: string };

function Checkbox({ name, label, defaultChecked, disabled, hint }: CheckboxProps) {
  const hintId = `${name}-hint`;
  return (
    <div>
      <label className={`inline-flex items-center gap-2 text-sm ${disabled ? "text-slate-600" : "cursor-pointer text-slate-700"}`}>
        <input
          type="checkbox"
          name={name}
          defaultChecked={defaultChecked}
          disabled={disabled}
          aria-describedby={hint ? hintId : undefined}
          className="size-4 rounded accent-brand-600 disabled:cursor-not-allowed"
        />
        {label}
      </label>
      {hint && (
        <p id={hintId} className="mt-0.5 ml-6 text-xs text-slate-600">
          {hint}
        </p>
      )}
    </div>
  );
}

type SwitchProps = { name: string; label: string; description: string; defaultChecked: boolean };

function Switch({ name, label, description, defaultChecked }: SwitchProps) {
  const descriptionId = `${name}-description`;
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4">
      <span>
        <span className="block text-sm font-semibold text-slate-800">{label}</span>
        <span id={descriptionId} className="block text-xs text-slate-500">
          {description}
        </span>
      </span>
      <input
        type="checkbox"
        role="switch"
        name={name}
        defaultChecked={defaultChecked}
        aria-describedby={descriptionId}
        className="peer sr-only"
      />
      <span
        aria-hidden="true"
        className="relative h-6 w-11 shrink-0 rounded-full bg-slate-300 transition-colors peer-checked:bg-brand-600 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand-600 after:absolute after:top-0.5 after:left-0.5 after:size-5 after:rounded-full after:bg-white after:shadow-sm after:transition-transform peer-checked:after:translate-x-5"
      />
    </label>
  );
}
