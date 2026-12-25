import { redirect } from "next/navigation";
import Link from "next/link";
import type { Metadata, Viewport } from "next";
import { AssistantChat } from "@/components/public/assistant/assistant-chat";
import { AssistantHero } from "@/components/public/assistant/assistant-hero";
import { ComingSoon, JsonLd } from "@/components/public/public-shell";
import { getPublicPortfolio } from "@/db/queries";
import { markdownToPlain, personJsonLd, truncate } from "@/lib/json-ld";
import { getSiteUrl } from "@/lib/site";
import { buildWorkMap } from "@/lib/work-map";
import { getAssistantPublicConfig } from "@/server/assistant/public-config";

/**
 * The home page is the assistant.
 *
 * The written portfolio it answers from lives at `/classic`, and that is still
 * where the sections, the anchors and the print layout are. This route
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
      <ComingSoon
        action={
          <Link href="/classic" className="action">
            See the portfolio
          </Link>
        }
      />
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
        map={buildWorkMap(portfolio)}
        intro={<AssistantHero name={profile.fullName} shortName={firstName} />}
      />
    </>
  );
}
