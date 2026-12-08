import { redirect } from "next/navigation";
import Link from "next/link";
import type { Metadata, Viewport } from "next";
import { AssistantChat } from "@/components/public/assistant/assistant-chat";
import { AssistantHero } from "@/components/public/assistant/assistant-hero";
import { JsonLd } from "@/components/public/public-shell";
import { getPublicPortfolio } from "@/db/queries";
import { markdownToPlain, personJsonLd, truncate } from "@/lib/json-ld";
import { heroStats } from "@/lib/portfolio-stats";
import { getSiteUrl } from "@/lib/site";
import { getAssistantPublicConfig } from "@/server/assistant/public-config";

/**
 * The home page is the assistant.
 *
 * The written portfolio it answers from lives at `/classic`, and that is still
 * where the seven sections, the anchors and the print layout are. This route
 * owns one h1 and one standfirst so there is real text here for a crawler and
 * a link preview, and the Person JSON-LD stays on the site root where it
 * belongs; everything else on screen is assembled from tool results at the
 * moment someone asks for it.
 *
 * With no OpenRouter key there is no assistant to show, so the route hands
 * over to `/classic` rather than rendering a chat box that cannot answer.
 */

export async function generateMetadata(): Promise<Metadata> {
  const { profile } = await getPublicPortfolio();
  if (!profile) return { title: "Portfolio", alternates: { canonical: "/" } };

  const title = `${profile.fullName} | ${profile.headline}`;
  const description = truncate(
    `Ask anything about ${profile.fullName} - projects, experience, skills and availability. ${markdownToPlain(profile.bio)}`,
    160,
  );
  return {
    title,
    description,
    alternates: { canonical: "/" },
    openGraph: { type: "profile", title, description, url: "/", siteName: profile.fullName },
    twitter: { card: "summary_large_image", title, description },
  };
}

/**
 * `resizes-content` keeps the composer above the on-screen keyboard: the
 * layout is a full-height column, so the viewport has to shrink with the
 * keyboard rather than let it overlay the bottom of the page.
 */
export const viewport: Viewport = {
  interactiveWidget: "resizes-content",
};

export default async function Home() {
  const config = getAssistantPublicConfig();
  if (!config.enabled) redirect("/classic");

  const portfolio = await getPublicPortfolio();
  const { profile } = portfolio;

  if (!profile) {
    return (
      <main className="bg-grain relative isolate grid min-h-screen place-items-center overflow-hidden bg-phase-bg px-6 text-center">
        <div aria-hidden className="aurora -z-10" />
        <div className="panel relative max-w-md px-8 py-10">
          <p className="eyebrow text-phase-accent">Portfolio</p>
          <h1 className="display mt-4 text-3xl">Content coming soon</h1>
          <p className="mt-3 text-muted-foreground">
            This portfolio is being put together. Please check back shortly.
          </p>
          <Link
            href="/classic"
            className="mt-6 inline-flex min-h-11 items-center rounded-full border border-border px-5 text-sm font-medium transition-colors hover:border-phase-accent/40 hover:text-phase-accent focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            See the portfolio
          </Link>
        </div>
      </main>
    );
  }

  const firstName = profile.fullName.trim().split(/\s+/)[0] ?? profile.fullName;

  return (
    <>
      <JsonLd data={personJsonLd(portfolio, getSiteUrl())} />
      <AssistantChat
        config={config}
        ownerName={profile.fullName}
        ownerShortName={firstName}
        intro={
          <AssistantHero
            name={profile.fullName}
            headline={profile.headline}
            location={profile.location}
            availableForWork={profile.availableForWork}
            stats={heroStats(portfolio)}
          />
        }
      />
    </>
  );
}
