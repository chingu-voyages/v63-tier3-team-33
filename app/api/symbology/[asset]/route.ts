import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { notFound } from "next/navigation";

const assets: Record<string, string> = {
  "qr.js": "text/javascript; charset=utf-8",
  "style.js": "text/javascript; charset=utf-8",
  "symbology.wasm": "application/wasm",
};

export async function GET(_request: Request, { params }: { params: Promise<{ asset: string }> }) {
  const { asset } = await params;
  const contentType = Object.hasOwn(assets, asset) ? assets[asset] : undefined;
  if (!contentType) notFound();
  const directory = join(process.cwd(), "node_modules", "@journey-to-code", "symbology");
  const bytes = await readFile(join(directory, asset));
  return new Response(bytes, { headers: { "Content-Type": contentType, "Cache-Control": "public, max-age=3600" } });
}
