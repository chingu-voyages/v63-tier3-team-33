"use client";

import { useEffect, useState } from "react";
import { loadBrowserQr, loadBrowserStyle, rasterLogo, renderQrWithFallback } from "@/lib/qr/browser";
import type { QrBrand } from "@/lib/qr/data";
import { qrPresetFor } from "@/lib/qr/rules";

type State = { src: string; warning?: string } | { error: string } | null;

export function BrandedQr({ data, brand, printable = false }: { data: string; brand: QrBrand; printable?: boolean }) {
  const [state, setState] = useState<State>(null);

  useEffect(() => {
    let active = true;
    let objectUrl = "";
    async function generate() {
      setState(null);
      try {
        const [qr, style] = await Promise.all([loadBrowserQr(), loadBrowserStyle()]);
        let logo: string | null = null;
        if (brand.logoUrl) {
          try {
            logo = await rasterLogo(brand.logoUrl);
          } catch (error) {
            console.warn("[qr] Skipping unavailable logo.", error);
          }
        }
        const white: [number, number, number] = [255, 255, 255];
        const dark = [brand.primaryColor, brand.secondaryColor].find((color) => {
          const parsed = style.parseColor(color);
          return parsed !== null && style.contrast(parsed, white) >= 4.5;
        });
        const color = dark ?? "#000000";
        const logoOption = logo ? { href: logo, size: 0.14, padding: 0.5 } : null;
        const rendered = renderQrWithFallback([
          () => style.styledQr(qr, data, {
            preset: qrPresetFor(data),
            colors: { foreground: color, background: "#ffffff", eyeFrame: color, eyeBall: color },
            logo: logoOption,
            title: "Event QR code",
          }),
          () => style.styledQr(qr, data, {
            preset: qrPresetFor(data),
            colors: { foreground: color, background: "#ffffff", eyeFrame: color, eyeBall: color },
            logo: null,
            title: "Event QR code",
          }),
          () => style.styledQr(qr, data, {
            preset: qrPresetFor(data),
            colors: { foreground: "#000000", background: "#ffffff", eyeFrame: "#000000", eyeBall: "#000000" },
            logo: null,
            title: "Event QR code",
          }),
        ], (result) => !!result.svg && !!result.report.verified);
        const result = rendered.value;
        if (!result.svg) throw new Error("The QR code could not be verified.");
        objectUrl = URL.createObjectURL(new Blob([result.svg], { type: "image/svg+xml" }));
        const warnings = [
          !logo && "No organization logo has been uploaded.",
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
  }, [data, brand.logoUrl, brand.primaryColor, brand.secondaryColor]);

  if (!state) return <p role="status">Preparing QR code...</p>;
  if ("error" in state) return <p role="alert" className="text-sm text-red-700">{state.error}</p>;
  return (
    <div className="space-y-3">
      {/* A blob URL keeps the ticket token out of image request logs. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={state.src} alt="Event QR code" className="w-64 max-w-full bg-white" />
      {state.warning && <p className="text-sm text-amber-800">{state.warning}</p>}
      {printable && <button type="button" onClick={() => window.print()} className="no-print rounded-xl bg-brand-600 px-4 py-2 text-sm font-bold text-white hover:bg-brand-700">Print QR code</button>}
    </div>
  );
}
