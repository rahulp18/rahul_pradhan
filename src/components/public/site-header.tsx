
import type { ReactNode } from "react";
import { ThemeSwitcher } from "@/components/theme/theme-switcher";
import Link from "next/link";
import { MobileNav, type NavItem } from "./mobile-nav";
import { PrimaryNav } from "./primary-nav";

export function SiteHeader({
  name,
  items,
  navBase = "",
  action,
}: {
  name: string;
  items: NavItem[];
  navBase?: string;
  /** Page-specific control, rendered before the theme switcher. */
  action?: ReactNode;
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
      {/* Scrim. Hidden while you are at the top of the page - the hero's own
          background, glow and network run up behind the bar, and anything
          painted here would cover them. It fades in only once content is
          scrolling underneath, and even then it is a gradient of the page's
          own `--phase-bg`, never a tinted fill, so it has no visible edge. */}
      <div aria-hidden="true" className="header-scrim" />

      {/* No surface of its own: no `.panel`, no border, no shadow, no blur.
          The bar is just the nav sitting on whatever the page is painting
          behind it, which on the home page is the hero's own background.
          A floating card up here cut a pale rectangle out of the hero.

          Height and top padding live in `globals.css` (.site-header-wrap /
          .site-header) so the bar can condense once the hero is behind you;
          Tailwind h-* utilities would win over that rule and freeze it. */}
      <div className="site-header-wrap relative px-3 sm:px-5">
        <header className="site-header mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-3 sm:px-5">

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

            {action}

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
