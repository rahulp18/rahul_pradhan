import type { ReactNode } from "react";
import type { PublicPortfolio } from "@/db/public-types";
import { serializeJsonLd } from "@/lib/json-ld";
import type { NavItem } from "./mobile-nav";
import { SiteFooter } from "./site-footer";
import { SiteMotion } from "./site-motion";
import { SiteHeader } from "./site-header";

/** In-page nav entries for the sections that will actually render. `base` is "" on the home page. */
export function buildNavItems(p: PublicPortfolio, base = ""): NavItem[] {
  const items: NavItem[] = [];
  if (p.profile) items.push({ href: `${base}#about`, label: "About" });
  if (p.projects.length) items.push({ href: `${base}#projects`, label: "Projects" });
  if (p.experiences.length) items.push({ href: `${base}#experience`, label: "Experience" });
  if (p.skillsByCategory.some((g) => g.skills.length)) items.push({ href: `${base}#skills`, label: "Skills" });
  if (p.education.length) items.push({ href: `${base}#education`, label: "Education" });
  if (p.profile) items.push({ href: `${base}#contact`, label: "Contact" });
  return items;
}

/** Skip link + header + main landmark + footer shared by the home page and project pages. */
export function PublicShell({
  portfolio,
  navBase = "",
  headerAction,
  children,
}: {
  portfolio: PublicPortfolio;
  navBase?: string;
  /** Optional control in the header's action row, left of the theme switcher. */
  headerAction?: ReactNode;
  children: ReactNode;
}) {
  const name = portfolio.profile?.fullName ?? "Portfolio";
  const items = buildNavItems(portfolio, navBase);
  return (
    <div id="top" className="flex min-h-screen flex-col bg-phase-bg">
      <SiteMotion />
      {/* Reading position. Outside <main> so it is chrome, not content. */}
      <div aria-hidden className="scroll-progress print:hidden" />
      <a
        href="#main"
        className="sr-only z-50 rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:outline-none focus:ring-3 focus:ring-ring/50"
      >
        Skip to content
      </a>
      <SiteHeader name={name} items={items} navBase={navBase} action={headerAction} />
      <main id="main" className="flex-1">
        {children}
      </main>
      <SiteFooter
        name={name}
        generatedAt={portfolio.generatedAt}
        items={items}
        tagline={portfolio.profile?.headline ?? null}
      />
    </div>
  );
}

export function JsonLd({ data }: { data: unknown }) {
  if (!data) return null;
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }} />;
}
