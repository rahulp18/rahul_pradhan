import type { CSSProperties } from "react";
import Link from "next/link";
import { ArrowUpIcon, SparklesIcon } from "lucide-react";
import type { NavItem } from "./mobile-nav";
import { UpdatedAt } from "./updated-at";

export function SiteFooter({
  name,
  generatedAt,
  items = [],
  tagline,
}: {
  name: string;
  generatedAt: string;
  items?: NavItem[];
  tagline?: string | null;
}) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");

  return (
    <footer className="relative mt-8 overflow-hidden border-t border-border/70 text-sm text-muted-foreground">
      <div
        aria-hidden
        className="bg-dots absolute inset-0"
        style={
          {
            "--dot-size": "22px",
            "--dot-mask": "radial-gradient(ellipse 70% 130% at 50% 100%, #000 5%, transparent 100%)",
          } as CSSProperties
        }
      />
      <div
        aria-hidden
        className="bg-grid absolute inset-0"
        style={
          {
            "--grid-size": "72px",
            "--grid-mask": "radial-gradient(ellipse 60% 120% at 50% 100%, #000 10%, transparent 100%)",
          } as CSSProperties
        }
      />

      <div className="relative mx-auto w-full max-w-6xl px-5 py-12 sm:px-8 sm:py-14">
        <div className="flex flex-col gap-10 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-sm">
            <div className="flex items-center gap-2.5">
              <span
                aria-hidden
                className="grid size-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-primary to-phase-accent text-xs font-bold text-primary-foreground"
              >
                {initials}
              </span>
              <span className="font-semibold tracking-tight text-foreground">{name}</span>
            </div>
            {tagline ? <p className="mt-3 text-pretty">{tagline}</p> : null}
            <Link
              href="/"
              className="mt-5 inline-flex min-h-10 items-center gap-1.5 rounded-full text-phase-accent outline-none transition-opacity hover:opacity-80 focus-visible:ring-3 focus-visible:ring-ring/50 print:hidden"
            >
              <SparklesIcon className="size-4" aria-hidden />
              Take the 3D tour
            </Link>
          </div>

          {items.length > 0 ? (
            <nav aria-label="Footer" className="print:hidden">
              <p className="eyebrow mb-4 text-muted-foreground/70">Sections</p>
              <ul className="grid grid-cols-2 gap-x-10 gap-y-1 sm:grid-cols-1 sm:gap-y-0.5">
                {items.map((i, n) => (
                  <li key={i.href}>
                    <a
                      href={i.href}
                      className="group inline-flex min-h-9 items-center gap-2.5 rounded-md outline-none transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
                    >
                      <span
                        aria-hidden
                        className="mono-data text-[0.625rem] text-muted-foreground/50 transition-colors group-hover:text-phase-accent"
                      >
                        {String(n).padStart(2, "0")}
                      </span>
                      {i.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          ) : null}
        </div>

        <div className="mono-data mt-10 flex flex-col items-center justify-between gap-3 border-t border-border/70 pt-6 text-xs sm:flex-row">
          <p>
            © {generatedAt.slice(0, 4)} {name}. All rights reserved.
          </p>
          <UpdatedAt iso={generatedAt} />
          <a
            href="#top"
            className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-border/80 bg-card/60 px-3.5 outline-none backdrop-blur-sm transition-colors hover:border-phase-accent/40 hover:text-phase-accent focus-visible:ring-3 focus-visible:ring-ring/50 print:hidden"
          >
            <ArrowUpIcon className="size-3.5" aria-hidden />
            Back to top
          </a>
        </div>
      </div>
    </footer>
  );
}
