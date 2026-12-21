"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { FieldError, FormAlert } from "@/app/(auth)/_components/form";
import { ChevronDownIcon } from "@/app/(auth)/_components/icons";
import { controlClass, Label } from "@/app/onboarding/_components/form-controls";
import { EVENT_CATEGORIES } from "@/lib/onboarding/event-settings-rules";
import { EMPTY_EVENT, type EventInput } from "@/lib/events/rules";
import { shouldConfirmHistoryNavigation } from "@/lib/events/navigation";
import { submitEvent } from "../actions";
import { EventSuggestions } from "./event-suggestions";
import { PlacePicker } from "./place-picker";

const fields = [
  { name: "name", label: "Event name", type: "text", placeholder: "e.g. Community Summit", required: true, maxLength: 150 },
  { name: "date", label: "Date", type: "date", required: true },
  { name: "time", label: "Time", type: "time", required: true },
  { name: "location", label: "Location", type: "text", placeholder: "Venue or online", required: true, maxLength: 250 },
  { name: "attendance", label: "Expected attendance", type: "number", placeholder: "e.g. 100", required: false },
] as const;

export function EventForm({ initial = EMPTY_EVENT, id, cancelHref = "/dashboard", suggest = false }: { initial?: EventInput; id?: string; cancelHref?: string; suggest?: boolean }) {
  const [values, setValues] = useState(initial);
  const [state, action, pending] = useActionState(submitEvent.bind(null, id ?? null), {});
  const formRef = useRef<HTMLFormElement>(null);
  const dirty = Object.keys(initial).some((key) => values[key as keyof EventInput] !== initial[key as keyof EventInput]);

  useEffect(() => {
    if (!dirty) return;
    function beforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault();
    }
    function confirmHistoryNavigation(event: Event) {
      if (!shouldConfirmHistoryNavigation(event)) return;
      if (window.confirm("Discard your unsaved changes?")) setValues(initial);
      else event.preventDefault();
    }
    function confirmNavigation(event: MouseEvent) {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const link = target.closest("a[href]");
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.button !== 0 || link?.getAttribute("target") === "_blank") return;
      if (link) {
        if (window.confirm("Discard your unsaved changes?")) setValues(initial);
        else {
          event.preventDefault();
          event.stopPropagation();
        }
      }
    }
    function confirmOtherSubmit(event: SubmitEvent) {
      if (event.target !== formRef.current) {
        if (window.confirm("Discard your unsaved changes?")) setValues(initial);
        else {
          event.preventDefault();
          event.stopPropagation();
        }
      }
    }
    window.addEventListener("beforeunload", beforeUnload);
    const navigation = "navigation" in window && window.navigation instanceof EventTarget ? window.navigation : null;
    navigation?.addEventListener("navigate", confirmHistoryNavigation);
    document.addEventListener("click", confirmNavigation, true);
    document.addEventListener("submit", confirmOtherSubmit, true);
    return () => {
      window.removeEventListener("beforeunload", beforeUnload);
      navigation?.removeEventListener("navigate", confirmHistoryNavigation);
      document.removeEventListener("click", confirmNavigation, true);
      document.removeEventListener("submit", confirmOtherSubmit, true);
    };
  }, [dirty, initial]);

  return (
    <form ref={formRef} action={action} noValidate className="space-y-5 rounded-2xl border border-line-strong bg-white p-5 shadow-sm sm:p-8">
      <FormAlert>{state.message}</FormAlert>
      {!id && <EventSuggestions initiallyOpen={suggest} onApply={(field, value) => setValues((current) => ({ ...current, [field]: value }))} />}
      <div className="grid gap-5 sm:grid-cols-2">
        {fields.map((field) => {
          const error = state.errors?.[field.name];
          return (
            <div key={field.name} className={field.name === "name" || field.name === "location" ? "sm:col-span-2" : ""}>
              <Label htmlFor={field.name} required={field.required}>{field.label}</Label>
              <input
                id={field.name} name={field.name} type={field.type} required={field.required}
                placeholder={"placeholder" in field ? field.placeholder : undefined}
                maxLength={"maxLength" in field ? field.maxLength : undefined}
                min={field.type === "number" ? 0 : undefined}
                max={field.type === "number" ? 2147483647 : undefined}
                step={field.type === "number" ? 1 : undefined}
                value={values[field.name]}
                onChange={(event) => setValues({ ...values, [field.name]: event.target.value })}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? `${field.name}-error` : undefined}
                className={`${controlClass} h-11 px-4`}
              />
              <FieldError id={`${field.name}-error`}>{error}</FieldError>
            </div>
          );
        })}
        <div>
          <Label htmlFor="category" required>Event type</Label>
          <div className="relative">
            <select
              id="category" name="category" required value={values.category}
              onChange={(event) => setValues({ ...values, category: event.target.value })}
              aria-invalid={state.errors?.category ? true : undefined}
              aria-describedby={state.errors?.category ? "category-error" : undefined}
              className={`${controlClass} h-11 appearance-none pr-10 pl-4`}
            >
              {EVENT_CATEGORIES.map((category) => <option key={category.value} value={category.value}>{category.label}</option>)}
            </select>
            <ChevronDownIcon className="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 text-slate-500" />
          </div>
          <FieldError id="category-error">{state.errors?.category}</FieldError>
        </div>
        <div className="sm:col-span-2">
          <p className="mb-1.5 block text-sm font-semibold text-slate-800">City <span className="font-normal text-slate-600">(Optional)</span></p>
          <PlacePicker label="Event city" invalid={!!state.errors?.placeName}
            value={values.placeName && values.latitude && values.longitude
              ? { name: values.placeName, latitude: Number(values.latitude), longitude: Number(values.longitude) } : null}
            onChange={(place) => setValues({
              ...values, placeName: place?.name ?? "", latitude: place?.latitude.toString() ?? "", longitude: place?.longitude.toString() ?? "",
            })} />
          <input type="hidden" name="placeName" value={values.placeName} />
          <input type="hidden" name="latitude" value={values.latitude} />
          <input type="hidden" name="longitude" value={values.longitude} />
          <p className="mt-1.5 text-xs text-slate-600">Lets guests find this event by city or distance. Leave empty for online events.</p>
          <FieldError id="placeName-error">{state.errors?.placeName}</FieldError>
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="description">Description</Label>
          <textarea
            id="description" name="description" rows={5} maxLength={5000}
            placeholder="Describe your event" value={values.description}
            onChange={(event) => setValues({ ...values, description: event.target.value })}
            aria-invalid={state.errors?.description ? true : undefined}
            aria-describedby={state.errors?.description ? "description-error" : undefined}
            className={`${controlClass} resize-y px-4 py-3`}
          />
          <FieldError id="description-error">{state.errors?.description}</FieldError>
        </div>
      </div>
      <div className="flex flex-wrap justify-end gap-3 border-t border-line pt-5">
        <Link href={id ? `/events/${id}` : cancelHref} className="rounded-xl border border-line-strong px-5 py-2.5 text-sm font-medium text-primary hover:bg-slate-50">Cancel</Link>
        <button disabled={pending} className="rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60">
          {pending ? "Saving..." : id ? "Save changes" : "Create event"}
        </button>
      </div>
    </form>
  );
}
