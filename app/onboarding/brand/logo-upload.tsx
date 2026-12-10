"use client";

import { useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { FieldError } from "@/app/(auth)/_components/form";
import { UploadIcon, XIcon } from "@/app/(auth)/_components/icons";
import { LOGO_TYPES, validateLogo } from "@/lib/onboarding/branding-rules";
import { Label, describedBy } from "../_components/form-controls";

type Props = {
  logoUrl: string | null;
  onLogoUrlChange: (url: string | null) => void;
  error?: string;
};

export function LogoUpload({ logoUrl, onLogoUrlChange, error }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [localError, setLocalError] = useState<string>();
  const [removed, setRemoved] = useState(false);
  const [dragging, setDragging] = useState(false);
  const shownError = localError ?? error;

  function accept(file: File | undefined) {
    const input = inputRef.current;
    if (!file || !input) return;
    const problem = validateLogo(file);
    setLocalError(problem);
    if (problem) {
      // Browsing has already swapped the file on the input, so the old logo is gone too. A rejected drop leaves it in place.
      if (input.files?.[0] === file) {
        input.value = "";
        onLogoUrlChange(null);
      }
      return;
    }
    if (input.files?.[0] !== file) {
      const transfer = new DataTransfer();
      transfer.items.add(file);
      input.files = transfer.files;
    }
    setRemoved(false);
    onLogoUrlChange(URL.createObjectURL(file));
  }

  function remove() {
    if (inputRef.current) inputRef.current.value = "";
    setLocalError(undefined);
    setRemoved(true);
    onLogoUrlChange(null);
  }

  function onDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setDragging(false);
    accept(event.dataTransfer.files[0]);
  }

  return (
    <div>
      <Label htmlFor="brand-logo">Upload Your Logo</Label>
      <div className="flex gap-3">
        <label
          htmlFor="brand-logo"
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={`flex min-h-32 flex-1 cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-4 py-5 text-center transition-colors has-focus-visible:ring-4 has-focus-visible:ring-brand-600/20 ${
            dragging ? "border-brand-600 bg-brand-50" : "border-brand-200 bg-brand-50/40 hover:border-brand-300"
          }`}
        >
          <span className="flex size-9 items-center justify-center rounded-full bg-brand-600 text-white">
            <UploadIcon />
          </span>
          <span className="text-sm text-slate-700">
            Drag and drop your logo here or <span className="font-semibold text-brand-600 underline">click to browse</span>
          </span>
          <span className="text-xs text-slate-400">PNG, JPG or SVG (Max 2MB)</span>
          <input
            ref={inputRef}
            id="brand-logo"
            name="logo"
            type="file"
            accept={LOGO_TYPES.join(",")}
            onChange={(event: ChangeEvent<HTMLInputElement>) => accept(event.target.files?.[0])}
            aria-invalid={shownError ? true : undefined}
            aria-describedby={describedBy(shownError && "brand-logo-error")}
            className="sr-only"
          />
        </label>

        {logoUrl && (
          <div className="relative flex size-32 shrink-0 items-center justify-center rounded-2xl border border-brand-100 bg-brand-50/60 p-3">
            {/* eslint-disable-next-line @next/next/no-img-element -- next/image can't load blob: URLs from the file picker */}
            <img src={logoUrl} alt="Your logo" className="max-h-full max-w-full object-contain" />
            <button
              type="button"
              onClick={remove}
              aria-label="Remove logo"
              className="absolute -top-2 -right-2 flex size-6 items-center justify-center rounded-full border border-brand-200 bg-white text-slate-500 shadow-xs hover:text-slate-800 focus-visible:outline-2 focus-visible:outline-brand-600"
            >
              <XIcon className="size-3.5" />
            </button>
          </div>
        )}
      </div>
      <input type="hidden" name="removeLogo" value={removed ? "1" : ""} />
      <FieldError id="brand-logo-error">{shownError}</FieldError>
    </div>
  );
}
