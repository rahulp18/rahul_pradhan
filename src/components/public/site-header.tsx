import Link from "next/link";
import { ThemeSwitcher } from "@/components/theme/theme-switcher";
import { MobileNav, type NavItem } from "./mobile-nav";

/** Sticky translucent header. `items` only contains sections that actually render. */
export function SiteHeader({ name, items, navBase = "" }: { name: string; items: NavItem[]; navBase?: string }) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
  return (
    <header className="sticky top-0 z-40 border-b bg-background/75 backdrop-blur-md print:hidden">
      <div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between gap-4 px-5 sm:px-8">
        <a
          href={`${navBase}#about`}
          className="flex min-w-0 items-center gap-2.5 rounded-md font-semibold tracking-tight outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <span
            aria-hidden
            className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary text-xs font-bold text-primary-foreground"
          >
            {initials}
          </span>
          <span className="truncate">{name}</span>
        </a>

        <nav aria-label="Primary" className="hidden md:block">
          <ul className="flex items-center gap-1">
            {items.map((i) => (
              <li key={i.href}>
                <a
                  href={i.href}
                  className="rounded-full px-3 py-2 text-sm text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  {i.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="/"
            className="hidden min-h-9 items-center rounded-full bg-phase-accent px-4 text-sm font-medium text-phase-accent-foreground outline-none transition hover:opacity-90 focus-visible:ring-3 focus-visible:ring-ring/50 lg:inline-flex"
          >
            Take the 3D tour
          </Link>
          <ThemeSwitcher />
          <MobileNav items={items} tourHref="/" />
        </div>
      </div>
    </header>
  );
}
