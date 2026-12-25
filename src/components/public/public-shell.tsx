import type { ReactNode } from "react";
import type { PublicPortfolio } from "@/db/public-types";
import { serializeJsonLd } from "@/lib/json-ld";
import type { NavItem } from "./mobile-nav";
import { SiteFooter } from "./site-footer";
import { SiteMotion } from "./site-motion";
import { SiteHeader } from "./site-header";

/** In-page nav entries for the sections that will actually render. `base` is "" on the portfolio page. */
export function buildNavItems(p: PublicPortfolio, base = ""): NavItem[] {
  const items: NavItem[] = [];
  if (p.projects.length) items.push({ href: `${base}#projects`, label: "Work" });
  if (p.experiences.length) items.push({ href: `${base}#experience`, label: "Career" });
  if (p.skillsByCategory.some((g) => g.skills.length)) items.push({ href: `${base}#skills`, label: "Skills" });
  if (p.education.length) items.push({ href: `${base}#education`, label: "Education" });
  if (p.profile) items.push({ href: `${base}#contact`, label: "Contact" });
  return items;
}

/** Skip link + header + main landmark + footer shared by the portfolio and project pages. */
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
    <div id="top" data-scope="public" className="flex min-h-screen flex-col bg-phase-bg">
      <SiteMotion />
      <a
        href="#main"
        className="sr-only z-[60] rounded-md bg-foreground px-4 py-2 text-sm font-semibold text-background focus:not-sr-only focus:fixed focus:top-4 focus:left-4"
      >
        Skip to content
      </a>
      <SiteHeader name={name} items={items} navBase={navBase} action={headerAction} />
      <main id="main" className="flex-1">
        {children}
      </main>
      {/* The portfolio page already ends on the address, set as large as it goes. */}
      <SiteFooter
        name={name}
        generatedAt={portfolio.generatedAt}
        email={navBase === "" ? null : (portfolio.profile?.email ?? null)}
      />
    </div>
  );
}

/** Shown on every public route until the owner has filled in a profile. */
export function ComingSoon({ action }: { action: ReactNode }) {
  return (
    <main data-scope="public" className="grid min-h-screen place-items-center bg-phase-bg px-6">
      <div className="max-w-xl">
        <h1 className="display text-4xl sm:text-6xl">This portfolio is being put together.</h1>
        <p className="mt-5 text-lg text-muted-foreground">Please check back shortly.</p>
        <div className="mt-8">{action}</div>
      </div>
    </main>
  );
}

export function JsonLd({ data }: { data: unknown }) {
  if (!data) return null;
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }} />;
}
