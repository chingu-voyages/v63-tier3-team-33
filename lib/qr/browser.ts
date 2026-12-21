import type { Qr } from "@journey-to-code/symbology";

let qrPromise: Promise<Qr> | undefined;

export function loadBrowserQr(): Promise<Qr> {
  if (!qrPromise) {
    const url = "/api/symbology/qr.js";
    qrPromise = import(/* webpackIgnore: true */ url)
      .then((module: typeof import("@journey-to-code/symbology")) => module.loadQr("/api/symbology/symbology.wasm"))
      .catch((error: unknown) => {
        qrPromise = undefined;
        throw error;
      });
  }
  return qrPromise;
}

type Style = typeof import("@journey-to-code/symbology/style");
let stylePromise: Promise<Style> | undefined;

export function loadBrowserStyle(): Promise<Style> {
  if (!stylePromise) {
    const url = "/api/symbology/style.js";
    stylePromise = (import(/* webpackIgnore: true */ url) as Promise<Style>).catch((error: unknown) => {
      stylePromise = undefined;
      throw error;
    });
  }
  return stylePromise;
}

export function renderQrWithFallback<TResult>(
  renders: Array<() => TResult>,
  isUsable: (result: TResult) => boolean,
): { value: TResult; attempt: number } {
  let lastError: unknown;
  for (let attempt = 0; attempt < renders.length; attempt += 1) {
    try {
      const value = renders[attempt]();
      if (isUsable(value)) return { value, attempt };
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError instanceof Error ? lastError : new Error("The QR code could not be rendered.");
}

export async function rasterLogo(url: string): Promise<string> {
  const response = await fetch(url);
  if (!response.ok) throw new Error("Could not load the organization logo.");
  const objectUrl = URL.createObjectURL(await response.blob());
  try {
    const image = new Image();
    image.src = objectUrl;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = 160;
    canvas.height = 160;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Could not prepare the organization logo.");
    const scale = Math.min(160 / image.width, 160 / image.height);
    const width = image.width * scale;
    const height = image.height * scale;
    context.drawImage(image, (160 - width) / 2, (160 - height) / 2, width, height);
    return canvas.toDataURL("image/png");
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
