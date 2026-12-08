import type { Metadata } from "next";
import { Geist, Geist_Mono, Newsreader } from "next/font/google";
import { MOTION_SCRIPT } from "@/theme/motion-script";
import { NO_FLASH_SCRIPT } from "@/theme/no-flash-script";
import { ThemeProvider } from "@/theme/theme-provider";
import { getSiteUrl } from "@/lib/site";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

/*
 * Display face.
 *
 * The page now speaks in three voices: a serif for the document's own voice
 * (the name, the section titles), a geometric sans for the interface, and a
 * mono for every measured thing. That triad is the typographic signature of
 * scientific publishing - and it is the cheapest way to stop looking like
 * every other Next.js portfolio, all of which ship Geist for everything.
 */
const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: "Portfolio",
  description: "Personal portfolio.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-phase="afternoon"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} ${newsreader.variable} h-full antialiased`}
    >
      <head>
        {/* Runs before first paint: sets data-phase / .dark from the visitor's clock + saved choice. */}
        <script dangerouslySetInnerHTML={{ __html: NO_FLASH_SCRIPT }} />
        {/* Also before first paint: arms the reveal/entrance motion, with a
            failsafe that disarms it if the client runtime never mounts. */}
        <script dangerouslySetInnerHTML={{ __html: MOTION_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col">
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
