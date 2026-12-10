import { Inter, Lato, Open_Sans, Poppins, Roboto } from "next/font/google";
import type { BrandFont } from "@/lib/onboarding/branding-rules";

const inter = Inter({ subsets: ["latin"], preload: false });
const roboto = Roboto({ subsets: ["latin"], weight: ["400", "700"], preload: false });
const poppins = Poppins({ subsets: ["latin"], weight: ["400", "700"], preload: false });
const openSans = Open_Sans({ subsets: ["latin"], preload: false });
const lato = Lato({ subsets: ["latin"], weight: ["400", "700"], preload: false });

export const BRAND_FONT_FAMILIES: Record<BrandFont, string> = {
  inter: inter.style.fontFamily,
  roboto: roboto.style.fontFamily,
  poppins: poppins.style.fontFamily,
  open_sans: openSans.style.fontFamily,
  lato: lato.style.fontFamily,
};
