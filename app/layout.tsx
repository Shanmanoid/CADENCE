import type { Metadata } from "next";
import type { ReactNode } from "react";
import { JetBrains_Mono, Inter } from "next/font/google";
import { ThemeProvider } from "../components/ThemeProvider";
import "./globals.css";

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400"],
  variable: "--font-inter",
  display: "swap",
});

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3030";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Cadence — Engineering Health Platform",
    template: "%s · Cadence",
  },
  description:
    "Real-time visibility into team velocity, code review patterns, and on-call rotation for engineering managers.",
  applicationName: "Cadence",
  authors: [{ name: "Yunus Huseynkhanov" }],
  openGraph: {
    title: "Cadence — Engineering Health Platform",
    description:
      "Engineering health platform for technical managers. PR velocity, review depth, incident response — all in one rhythm.",
    url: "/",
    siteName: "Cadence",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Cadence",
    description: "Engineering health platform for technical managers.",
  },
};

// Runs blocking before body parse so data-theme + data-density are applied
// before first paint. Mirrors the on-disk format used by lib/theme-store.ts
// (raw strings in two localStorage keys). Each value is validated against
// allowed enum before setAttribute — prevents invalid attrs from corrupted
// localStorage.
const NO_FLASH_SCRIPT = `(function(){try{var t=localStorage.getItem('cadence-theme');if(t!=='dark'&&t!=='light'){t=window.matchMedia('(prefers-color-scheme: light)').matches?'light':'dark';}document.documentElement.setAttribute('data-theme',t);var d=localStorage.getItem('cadence-density');if(d!=='compact'&&d!=='comfortable'){d='comfortable';}document.documentElement.setAttribute('data-density',d);}catch(e){document.documentElement.setAttribute('data-theme','dark');document.documentElement.setAttribute('data-density','comfortable');}})();`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${jetbrainsMono.variable} ${inter.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: NO_FLASH_SCRIPT }} />
      </head>
      <body>
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
