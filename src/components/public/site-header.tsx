
import { ThemeSwitcher } from "@/components/theme/theme-switcher";
import { ArrowUpRight, Sparkles } from "lucide-react";
import Link from "next/link";
import { MobileNav, type NavItem } from "./mobile-nav";
import { PrimaryNav } from "./primary-nav";

export function SiteHeader({
  name,
  items,
  navBase = "",
}: {
  name: string;
  items: NavItem[];
  navBase?: string;
}) {
  const initials = name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join("");

  return (
    <div className="sticky top-0 z-50 print:hidden">
      {/* Background blur */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bg  inset-x-0 top-0 h-24 bg-background/70 backdrop-blur-xl [mask-image:linear-gradient(to_bottom,#000_65%,transparent)]"
      />

      <div className="relative px-3 pt-3 sm:px-5 sm:pt-4">
        <header className="panel mx-auto flex h-14 w-full max-w-6xl items-center justify-between gap-3 rounded-full border border-border/60 bg-background/85 px-3 shadow-[var(--elev-2)] backdrop-blur-2xl transition-colors duration-300 sm:h-16 sm:px-5">

          {/* Brand */}
          <Link
            href={`${navBase}#about`}
            aria-label={`${name} - About`}
            className="group flex min-w-0 shrink-0 items-center gap-2.5 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
          >
            {/* A squared monogram, not a circular avatar: the shape says
                "mark" rather than "profile picture". */}
            <span className="mono-data relative grid size-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-primary to-phase-accent text-xs font-bold tracking-tight text-primary-foreground shadow-[var(--elev-1)] ring-1 ring-foreground/10 ring-inset transition-transform duration-300 group-hover:scale-105 sm:size-10">
              {initials}
            </span>

            <span className="hidden truncate text-sm font-semibold tracking-tight sm:block">
              {name}
            </span>
          </Link>

          {/* Desktop navigation */}
          <div className="hidden md:flex md:flex-1 md:justify-center">
            <PrimaryNav items={items} />
          </div>

          {/* Actions */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">

            <Link
              href="/"
              className="group inline-flex min-h-9 items-center gap-2 rounded-full bg-phase-accent px-3 text-xs font-semibold text-phase-accent-foreground shadow-[var(--elev-1)] outline-none transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[var(--elev-2)] focus-visible:ring-2 focus-visible:ring-ring/50 sm:min-h-10 sm:px-4 sm:text-sm"
            >
              <Sparkles className="size-3.5 transition-transform duration-300 group-hover:rotate-12 sm:size-4" />

              <span className="hidden sm:inline">Explore 3D Tour</span>
              <span className="sm:hidden">3D Tour</span>

              <ArrowUpRight className="hidden size-3.5 opacity-70 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 sm:block" />
            </Link>

            <ThemeSwitcher />

            <div className="md:hidden">
              <MobileNav items={items} tourHref="/" />
            </div>
          </div>
        </header>
      </div>
    </div>
  );
}
