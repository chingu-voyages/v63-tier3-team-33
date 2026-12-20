"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/app/_components/ui/button";
import { Icon } from "@/app/_components/ui/icon";
import { CreationOptionCard } from "./creation-option-card";
import {
  eventCreationOptions,
  type CreationMethod,
} from "./creation-options";

const templates = ["Conference", "Webinar", "Workshop", "Networking"];

export function EventCreationDialog() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [selectedMethod, setSelectedMethod] = useState<CreationMethod>("ai");
  const [selectedTemplate, setSelectedTemplate] = useState("Conference");
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  const closeDialog = useCallback(() => {
    triggerRef.current?.focus();
    setOpen(false);
  }, []);

  useEffect(() => {
    if (!open) return;

    closeRef.current?.focus();
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        closeDialog();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, closeDialog]);

  return (
    <>
      <Button
        ref={triggerRef}
        size="sm"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls="event-creation-dialog"
      >
        <Icon name="plus" className="size-4 shrink-0" />
        Create Event
      </Button>

      {open && (
        <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto p-4 sm:p-6">
          <button
            type="button"
            aria-label="Close event creation dialog"
            onClick={closeDialog}
            className="absolute inset-0 bg-primary/45 backdrop-blur-sm"
          />

          <section
            id="event-creation-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="event-creation-title"
            aria-describedby="event-creation-description"
            className="relative z-10 max-h-[calc(100vh-2rem)] w-full max-w-4xl overflow-y-auto rounded-2xl border border-line-strong bg-secondary p-5 shadow-2xl sm:p-8"
          >
            <header className="flex items-start justify-between gap-4">
              <div className="space-y-1.5">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-sm font-medium text-brand-600">
                  <Icon name="star" className="size-3.5" />
                  Event Creation
                </span>
                <h2
                  id="event-creation-title"
                  className="text-2xl font-bold tracking-tight text-primary sm:text-3xl"
                >
                  How would you like to create your event?
                </h2>
                <p
                  id="event-creation-description"
                  className="text-sm text-primary-light/75"
                >
                  Choose your preferred workflow to get started.
                </p>
              </div>
              <button
                ref={closeRef}
                type="button"
                aria-label="Close dialog"
                onClick={closeDialog}
                className="grid size-8 shrink-0 place-items-center rounded-full bg-primary/5 text-primary/80 transition-colors hover:bg-primary/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
              >
                <Icon name="close" />
              </button>
            </header>

            <div
              aria-hidden="true"
              className="my-6 border-t border-line"
            />

            <div className="grid min-w-0 grid-cols-1 gap-4 md:grid-cols-2">
              {eventCreationOptions.map((option) => (
                <CreationOptionCard
                  key={option.method}
                  method={option.method}
                  selected={selectedMethod === option.method}
                  badge={option.badge}
                  badgeIcon={option.badgeIcon && <Icon {...option.badgeIcon} />}
                  title={option.title}
                  description={option.description}
                  icon={<Icon {...option.icon} />}
                  features={option.features}
                >
                  <Button
                    variant={option.button.variant}
                    size="sm"
                    fullWidth
                    onClick={() => {
                      setSelectedMethod(option.method);
                      router.push(option.method === "ai" ? "/events/new?assist=1" : "/events/new");
                    }}
                    aria-label={option.button.ariaLabel}
                  >
                    {option.button.label} <Icon {...option.button.icon} />
                  </Button>
                </CreationOptionCard>
              ))}
            </div>
            <footer className="mt-5 flex flex-col gap-4 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span className="mr-1 text-primary/70">
                  Or start with a template:
                </span>
                {templates.map((template) => (
                  <button
                    key={template}
                    type="button"
                    aria-pressed={selectedTemplate === template}
                    onClick={() => setSelectedTemplate(template)}
                    className="rounded-lg bg-primary/5 px-2.5 py-1 font-medium text-primary-light/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
                  >
                    {template}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={closeDialog}
                className="self-end font-medium text-primary-light/80 hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 sm:self-auto"
              >
                Cancel
              </button>
            </footer>
          </section>
        </div>
      )}
    </>
  );
}
