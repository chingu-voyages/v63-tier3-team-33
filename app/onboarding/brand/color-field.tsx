"use client";

import { useState } from "react";
import { FieldError } from "@/app/(auth)/_components/form";
import { BRANDING_MESSAGES, isValidHex, normaliseHex } from "@/lib/onboarding/branding-rules";
import { Label, controlClass, describedBy } from "../_components/form-controls";

type Props = {
  id: string;
  name: string;
  label: string;
  color: string;
  onColorChange: (hex: string) => void;
  error?: string;
};

export function ColorField({ id, name, label, color, onColorChange, error }: Props) {
  const [text, setText] = useState(color);
  const textIsValid = isValidHex(normaliseHex(text));
  const shownError = textIsValid ? error : BRANDING_MESSAGES.colorInvalid;
  const errorId = `${id}-error`;

  function updateText(value: string) {
    setText(value);
    const hex = normaliseHex(value);
    if (isValidHex(hex)) onColorChange(hex);
  }

  return (
    <div>
      <Label htmlFor={id} required>
        {label}
      </Label>
      <div className="relative">
        <input
          type="color"
          aria-label={`Pick ${label.toLowerCase()}`}
          value={color.toLowerCase()}
          onChange={(event) => updateText(event.target.value.toUpperCase())}
          className="absolute top-1/2 left-3 size-7 -translate-y-1/2 cursor-pointer appearance-none rounded-full border-0 bg-transparent p-0 [&::-moz-color-swatch]:rounded-full [&::-moz-color-swatch]:border-0 [&::-webkit-color-swatch]:rounded-full [&::-webkit-color-swatch]:border-0 [&::-webkit-color-swatch-wrapper]:p-0"
        />
        <input
          id={id}
          name={name}
          type="text"
          required
          maxLength={7}
          spellCheck={false}
          autoComplete="off"
          value={text}
          onChange={(event) => updateText(event.target.value)}
          aria-invalid={shownError ? true : undefined}
          aria-describedby={describedBy(shownError && errorId)}
          className={`${controlClass} h-11 pr-4 pl-13 uppercase`}
        />
      </div>
      <FieldError id={errorId}>{shownError}</FieldError>
    </div>
  );
}
