import { safeHref } from "@/lib/safe-href";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeftIcon, ArrowRightIcon, ArrowUpRightIcon } from "lucide-react";
import { cn } from "cn";
import { getPublicPortfolio, getPublicProjectBySlug, getPublicProjectSlugs } from "@/db/queries";
import { formatRange } from "@/lib/format";
import { getSiteUrl } from "@/lib/site";
import { projectJsonLd } from "@/lib/json-ld";
import { GalleryLightbox } from "@/components/public/gallery-lightbox";
import { Markdown } from "@/components/public/markdown";
import { JsonLd, PublicShell } from "@/components/public/public-shell";
import { ProjectPlate } from "@/components/public/project-plate";
import { ExternalLinkHint } from "@/components/public/sections/section-shell";
import { techNames } from "@/db/dto";
import { sharedWith } from "@/lib/work-map";

// Cache Components rejects an empty generateStaticParams, so an empty DB yields a sentinel
// that the page turns into notFound().
const PLACEHOLDER = "__no-projects__";

export async function generateStaticParams() {
  const slugs = await getPublicProjectSlugs();
  return (slugs.length ? slugs : [PLACEHOLDER]).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/projects/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  if (slug === PLACEHOLDER) return {};
  const [project, { profile }] = await Promise.all([getPublicProjectBySlug(slug), getPublicPortfolio()]);
  if (!project) return {};
  const title = profile ? `${project.title} | ${profile.fullName}` : project.title;
  const url = `/projects/${project.slug}`;
  return {
    title,
    description: project.summary,
    alternates: { canonical: url },
    openGraph: { type: "article", title, description: project.summary, url },
    twitter: { card: "summary_large_image", title, description: project.summary },
  };
}

export default async function ProjectPage({ params }: PageProps<"/projects/[slug]">) {
  const { slug } = await params;
  if (slug === PLACEHOLDER) notFound();
  const [project, portfolio] = await Promise.all([getPublicProjectBySlug(slug), getPublicPortfolio()]);
  if (!project) notFound();

  const list = portfolio.projects;
  const at = list.findIndex((p) => p.slug === project.slug);
  const prev = at > 0 ? list[at - 1] : null;
  const next = at >= 0 && at < list.length - 1 ? list[at + 1] : null;
  const dates = formatRange(project.startDate, project.endDate);
  const live = project.liveUrl ? safeHref(project.liveUrl) : null;
  const repo = project.repoUrl ? safeHref(project.repoUrl) : null;
  const names = techNames(project.techStack, project.skills);
  const shared = sharedWith(portfolio, project.slug);
  // With nothing to read or look at, the facts take the whole row instead of a sidebar.
  const hasStory = Boolean(project.description) || project.gallery.length > 0;

  return (
    <PublicShell portfolio={portfolio} navBase="/classic">
      <JsonLd data={projectJsonLd(project, portfolio.profile?.fullName ?? null, getSiteUrl())} />
      <article className="page-width pt-6 pb-20 sm:pt-10 sm:pb-28">
        <Link href="/classic#projects" className="text-link inline-flex min-h-10 items-center gap-1.5 print:hidden">
          <ArrowLeftIcon className="size-4" aria-hidden />
          All work
        </Link>

        <header className="mt-5 grid gap-x-12 gap-y-6 lg:grid-cols-12 lg:items-end">
          <h1
            className={cn(
              "display break-words lg:col-span-8",
              // A sentence-long title at poster size would push the project itself off the screen.
              project.title.length > 32 ? "text-[clamp(2rem,4.6vw,4rem)]" : "text-[clamp(2.5rem,7.5vw,6.5rem)]",
            )}
          >
            {project.title}
          </h1>
          <div className="lg:col-span-4">
            <p className="max-w-[48ch] text-xl/8">{project.summary}</p>
            {live || repo ? (
              <div className="mt-5 flex flex-wrap gap-3 print:hidden">
                {live ? (
                  <a href={live} target="_blank" rel="noopener noreferrer" className="action action-solid">
                    Live site
                    <ArrowUpRightIcon className="size-4" aria-hidden />
                    <ExternalLinkHint />
                  </a>
                ) : null}
                {repo ? (
                  <a href={repo} target="_blank" rel="noopener noreferrer" className="action">
                    Code
                    <ArrowUpRightIcon className="size-4" aria-hidden />
                    <ExternalLinkHint />
                  </a>
                ) : null}
              </div>
            ) : null}
          </div>
        </header>

        <ProjectPlate
          coverUrl={project.coverUrl}
          names={names}
          sizes="(min-width: 1440px) 1300px, 92vw"
          className="mt-10 aspect-[16/10] w-full sm:mt-14 md:aspect-[2/1] print:hidden"
        />

        <div className={cn("mt-12 sm:mt-16", hasStory && "grid gap-12 lg:grid-cols-12")}>
          {hasStory ? (
            <div className="min-w-0 lg:col-span-8">
              {project.description ? (
                <Markdown topLevel={2} className="max-w-[68ch] text-lg text-foreground">
                  {project.description}
                </Markdown>
              ) : null}
              {project.gallery.length > 0 ? (
                <section aria-labelledby="gallery-heading" className={project.description ? "mt-14" : undefined}>
                  <h2 id="gallery-heading" className="wide mb-5 text-2xl">
                    Gallery
                  </h2>
                  <GalleryLightbox images={project.gallery} title={project.title} />
                </section>
              ) : null}
            </div>
          ) : null}

          <aside className={hasStory ? "space-y-8 lg:col-span-4" : "grid gap-x-12 gap-y-8 md:grid-cols-3"}>
            {names.length > 0 ? (
              <section aria-labelledby="stack-heading">
                <h2 id="stack-heading" className="font-bold">
                  Built with
                </h2>
                <p className="mt-1.5 text-lg">{names.join(", ")}</p>
              </section>
            ) : null}
            {dates ? (
              <section aria-labelledby="dates-heading">
                <h2 id="dates-heading" className="font-bold">
                  When
                </h2>
                <p className="mt-1.5 text-lg">{dates}</p>
              </section>
            ) : null}
            {shared.length > 0 ? (
              <section aria-labelledby="shared-heading" className="print:hidden">
                <h2 id="shared-heading" className="font-bold">
                  Where else these were used
                </h2>
                <dl className="mt-2 space-y-2.5">
                  {shared.map((row) => (
                    <div key={row.skill}>
                      <dt className="text-muted-foreground">{row.skill}</dt>
                      <dd className="flex flex-wrap gap-x-4 gap-y-0.5 text-lg">
                        {row.others.map((node) => (
                          <Link key={node.id} href={node.href} className="text-link">
                            {node.label}
                          </Link>
                        ))}
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>
            ) : null}
          </aside>
        </div>

        {prev || next ? (
          <nav
            aria-label="More projects"
            className="mt-20 grid gap-x-12 gap-y-8 border-t-2 border-foreground pt-7 sm:grid-cols-2 print:hidden"
          >
            {prev ? (
              <Link href={`/projects/${prev.slug}`} className="group w-fit rounded-sm">
                <span className="flex items-center gap-1.5 text-muted-foreground">
                  <ArrowLeftIcon className="size-4" aria-hidden />
                  Previous
                </span>
                <span className="wide mt-1 block text-2xl leading-tight break-words group-hover:underline sm:text-3xl">
                  {prev.title}
                </span>
              </Link>
            ) : null}
            {next ? (
              <Link
                href={`/projects/${next.slug}`}
                className="group w-fit rounded-sm sm:col-start-2 sm:justify-self-end sm:text-right"
              >
                <span className="flex items-center gap-1.5 text-muted-foreground sm:justify-end">
                  Next
                  <ArrowRightIcon className="size-4" aria-hidden />
                </span>
                <span className="wide mt-1 block text-2xl leading-tight break-words group-hover:underline sm:text-3xl">
                  {next.title}
                </span>
              </Link>
            ) : null}
          </nav>
        ) : null}
      </article>
    </PublicShell>
  );
}
