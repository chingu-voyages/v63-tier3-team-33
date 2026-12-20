import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { ServiceWorkerRegistration } from "./_components/service-worker-registration";
import "./globals.css";
import { oauthCallbackOrigin } from "@/lib/auth/oauth";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

let siteUrl = "http://localhost:3000";
try {
  siteUrl = oauthCallbackOrigin({
    vercelEnv: process.env.VERCEL_ENV,
    vercelUrl: process.env.VERCEL_URL,
    productionUrl: process.env.VERCEL_PROJECT_PRODUCTION_URL,
    configuredUrl: process.env.OAUTH_SITE_URL ?? process.env.NEXT_PUBLIC_SITE_URL,
    previewUrl: process.env.OAUTH_PREVIEW_URL,
  });
} catch {
  // Metadata can still render; Google sign-in fails closed in the server action.
}

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "EventPlanner", template: "%s · EventPlanner" },
  description: "Plan events and invite guests with EventPlanner.",
  openGraph: {
    type: "website",
    siteName: "EventPlanner",
    title: "EventPlanner | Plan smarter. Host better.",
    description: "Create events, manage attendees, and measure results with EventPlanner.",
  },
  twitter: { card: "summary_large_image" },
  appleWebApp: { capable: true, title: "EventPlanner", statusBarStyle: "default" },
  icons: { apple: "/pwa/apple-touch-icon.png" },
};

export const viewport: Viewport = { themeColor: "#6d28d9" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <ServiceWorkerRegistration />
        {children}
      </body>
    </html>
  );
}
