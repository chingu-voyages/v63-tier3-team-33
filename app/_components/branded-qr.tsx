"use client";

import { useEffect, useState } from "react";
import { loadBrowserQr, loadBrowserStyle, rasterLogo, renderQrWithFallback } from "@/lib/qr/browser";
import type { QrBrand } from "@/lib/qr/data";
import { qrPresetFor } from "@/lib/qr/rules";
import { useBrowserSpelling } from "@/lib/locale/browser";
import { localizeSpelling } from "@/lib/locale/rules";

type State = { src: string; warning?: string } | { error: string } | null;

const WHITE: [number, number, number] = [255, 255, 255];
const BLACK = "#000000";

type Props = {
  data: string;
  brand: QrBrand;
  printable?: boolean;
  /** Short call to action drawn under the code by symbology (up to 32 characters). */
  caption?: string;
  /** Accessible name of the QR image. */
  label?: string;
};

export function BrandedQr({ data, brand, printable = false, caption, label = "Event QR code" }: Props) {
  const [state, setState] = useState<State>(null);
  const spelling = useBrowserSpelling();

  useEffect(() => {
    let active = true;
    let objectUrl = "";
    async function generate() {
      setState(null);
      try {
        // The WASM encoder, the styler and the logo download are independent, so fetch them together.
        const [qr, style, logo] = await Promise.all([
          loadBrowserQr(),
          loadBrowserStyle(),
          brand.logoUrl
            ? rasterLogo(brand.logoUrl).catch((error: unknown) => {
              console.warn("[qr] Skipping unavailable logo.", error);
              return null;
            })
            : null,
        ]);
        const dark = [brand.primaryColor, brand.secondaryColor].find((color) => {
          const parsed = style.parseColor(color);
          return parsed !== null && style.contrast(parsed, WHITE) >= 4.5;
        });
        const preset = qrPresetFor(data);
        // Every result is decoded back by symbology; fall back until one verifies.
        const render = (color: string, withLogo: boolean) => () => style.styledQr(qr, data, {
          preset,
          colors: { foreground: color, background: "#ffffff", eyeFrame: color, eyeBall: color },
          logo: withLogo && logo ? { href: logo, size: 0.14, padding: 0.5 } : null,
          frame: caption ? { text: caption, color, textColor: "#ffffff" } : null,
          title: label,
        });
        const rendered = renderQrWithFallback(
          [render(dark ?? BLACK, true), render(dark ?? BLACK, false), render(BLACK, false)],
          (result) => !!result.svg && !!result.report.verified,
        );
        const result = rendered.value;
        if (!result.svg) throw new Error("The QR code could not be verified.");
        objectUrl = URL.createObjectURL(new Blob([result.svg], { type: "image/svg+xml" }));
        const warnings = [
          !logo && "No organisation logo has been uploaded.",
          !dark && "Brand colors lack contrast, so black is used for reliable scanning.",
          rendered.attempt === 1 && "The logo could not be added, so the QR code was generated without it.",
          rendered.attempt === 2 && "Brand colors could not be used, so the QR code was generated in black.",
        ].filter(Boolean);
        if (active) setState({ src: objectUrl, warning: warnings.join(" ") || undefined });
        else URL.revokeObjectURL(objectUrl);
      } catch (error) {
        console.error("[qr]", error);
        if (active) setState({ error: "Could not create a scannable QR code. Try again." });
      }
    }
    void generate();
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [data, brand.logoUrl, brand.primaryColor, brand.secondaryColor, caption, label]);

  if (!state) return <p role="status">Preparing QR code...</p>;
  if ("error" in state) return <p role="alert" className="text-sm text-red-700">{state.error}</p>;
  return (
    <div className="space-y-3">
      {/* A blob URL keeps the ticket token out of image request logs. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={state.src} alt={label} className="w-64 max-w-full bg-white" />
      {state.warning && <p className="text-sm text-amber-800">{localizeSpelling(state.warning, spelling)}</p>}
      {printable && <button type="button" onClick={() => window.print()} className="no-print rounded-xl bg-brand-600 px-4 py-2 text-sm font-bold text-white hover:bg-brand-700">Print QR code</button>}
    </div>
  );
}
