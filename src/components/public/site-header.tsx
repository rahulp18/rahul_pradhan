import type { ReactNode } from "react";
import Link from "next/link";
import { ThemeSwitcher } from "@/components/theme/theme-switcher";
import { MobileNav, type NavItem } from "./mobile-nav";
import { PrimaryNav } from "./primary-nav";

/** The bar. Its surface, or lack of one, lives in `globals.css` (`.site-bar`). */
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
  return (
    <header className="site-bar print:hidden">
      <div className="site-bar-row page-width flex items-center justify-between gap-4">
        <Link href={navBase || "#top"} className="wide min-w-0 truncate rounded-sm text-lg">
          {name}
        </Link>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <PrimaryNav items={items} />
          {action}
          <ThemeSwitcher />
          <MobileNav items={items} />
        </div>
      </div>
    </header>
  );
}
