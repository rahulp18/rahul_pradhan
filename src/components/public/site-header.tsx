
import { ThemeSwitcher } from "@/components/theme/theme-switcher";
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
      {/* Scrim. Not a tinted fill and not a masked backdrop-blur: both of
          those draw a band with an edge, and `--background` is a different
          lightness AND a different hue from `--phase-bg`, so the old strip
          laid a paler, less-blue veil over the top of a tinted hero. A
          gradient that starts at the page's own colour cannot show a seam. */}
      <div aria-hidden="true" className="header-scrim" />

      {/* Height and top padding live in `globals.css` (.site-header-wrap /
          .site-header) so the bar can condense once the hero is behind you;
          Tailwind h-* utilities would win over that rule and freeze it. */}
      <div className="site-header-wrap relative px-3 sm:px-5">
        <header className="site-header panel mx-auto flex w-full max-w-6xl items-center justify-between gap-3 rounded-full border border-border/60 px-3 shadow-[var(--elev-2)] backdrop-blur-2xl sm:px-5">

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

            <ThemeSwitcher />

            <div className="md:hidden">
              <MobileNav items={items} />
            </div>
          </div>
        </header>
      </div>
    </div>
  );
}
