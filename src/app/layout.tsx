import type { Metadata } from "next";
import { Geist, Geist_Mono, Mona_Sans, Newsreader } from "next/font/google";
import { MOTION_SCRIPT } from "@/theme/motion-script";
import { NO_FLASH_SCRIPT } from "@/theme/no-flash-script";
import { ThemeProvider } from "@/theme/theme-provider";
import { getSiteUrl } from "@/lib/site";
import "./globals.css";

/*
 * The public site's one family. The width axis is what makes one enough: names
 * and headings are the same letters drawn wide and heavy (`.display`, `.wide`).
 */
const monaSans = Mona_Sans({
  variable: "--font-mona-sans",
  subsets: ["latin"],
  axes: ["wdth"],
});

/* Geist is the admin's interface face, Newsreader its card and dialog titles, and
   Geist Mono sets code. None is on screen when a public page first paints, so
   none is worth a preload there. */
const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  preload: false,
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  preload: false,
});

const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin"],
  preload: false,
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
      className={`${monaSans.variable} ${geistSans.variable} ${geistMono.variable} ${newsreader.variable} h-full antialiased`}
    >
      <head>
        {/* Runs before first paint: sets data-phase / .dark from the visitor's clock + saved choice. */}
        <script dangerouslySetInnerHTML={{ __html: NO_FLASH_SCRIPT }} />
        {/* Also before first paint: arms the scroll-triggered motion, with a
            failsafe that disarms it if the client runtime never mounts. */}
        <script dangerouslySetInnerHTML={{ __html: MOTION_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col">
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
