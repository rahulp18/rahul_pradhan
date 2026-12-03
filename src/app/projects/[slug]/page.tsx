import { safeHref } from "@/lib/safe-href";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeftIcon, ArrowRightIcon, ArrowUpRightIcon, CodeIcon, StarIcon } from "lucide-react";
import { getPublicPortfolio, getPublicProjectBySlug, getPublicProjectSlugs } from "@/db/queries";
import { formatRange } from "@/lib/format";
import { getSiteUrl } from "@/lib/site";
import { projectJsonLd } from "@/lib/json-ld";
import { GalleryLightbox } from "@/components/public/gallery-lightbox";
import { Markdown } from "@/components/public/markdown";
import { JsonLd, PublicShell } from "@/components/public/public-shell";
import { ChipList, ExternalLinkHint } from "@/components/public/sections/section-shell";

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

const pill =
  "inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-sm font-medium outline-none transition hover:border-phase-accent hover:text-phase-accent focus-visible:ring-3 focus-visible:ring-ring/50";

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

  return (
    <PublicShell portfolio={portfolio} navBase="/classic">
      <JsonLd data={projectJsonLd(project, portfolio.profile?.fullName ?? null, getSiteUrl())} />
      <article className="mx-auto w-full max-w-4xl px-5 py-10 sm:px-8 sm:py-16">
        <Link
          href="/classic#projects"
          className="inline-flex min-h-11 items-center gap-1.5 rounded-full text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <ArrowLeftIcon className="size-4" aria-hidden />
          All projects
        </Link>

        <header className="mt-4 space-y-4">
          {project.featured ? (
            <p className="inline-flex items-center gap-1 rounded-full bg-phase-accent-soft px-2.5 py-1 text-xs font-medium text-phase-accent">
              <StarIcon className="size-3" aria-hidden />
              Featured project
            </p>
          ) : null}
          <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-5xl">{project.title}</h1>
          <p className="text-lg text-muted-foreground text-pretty">{project.summary}</p>
          {dates ? <p className="text-sm text-muted-foreground">{dates}</p> : null}
          {project.liveUrl || project.repoUrl ? (
            <div className="flex flex-wrap gap-3 pt-1 print:hidden">
              {project.liveUrl ? (
                <a href={safeHref(project.liveUrl) ?? undefined} target="_blank" rel="noopener noreferrer" className={pill}>
                  Live demo <ArrowUpRightIcon className="size-4" aria-hidden />
                  <ExternalLinkHint />
                </a>
              ) : null}
              {project.repoUrl ? (
                <a href={safeHref(project.repoUrl) ?? undefined} target="_blank" rel="noopener noreferrer" className={pill}>
                  <CodeIcon className="size-4" aria-hidden /> Source code
                  <ExternalLinkHint />
                </a>
              ) : null}
            </div>
          ) : null}
        </header>

        {project.coverUrl ? (
          <div className="relative mt-8 aspect-video w-full overflow-hidden rounded-2xl border bg-muted shadow-sm">
            <Image
              src={project.coverUrl}
              alt={`Cover image for ${project.title}`}
              fill
              sizes="(min-width: 896px) 896px, 100vw"
              preload
              unoptimized
              className="object-cover"
            />
          </div>
        ) : null}

        {project.description ? <Markdown topLevel={2} className="mt-10 text-base">{project.description}</Markdown> : null}

        {project.techStack.length > 0 ? (
          <section aria-labelledby="stack-heading" className="mt-10">
            <h2 id="stack-heading" className="mb-3 text-lg font-semibold tracking-tight">
              Built with
            </h2>
            <ChipList items={project.techStack} label={`Technologies for ${project.title}`} />
          </section>
        ) : null}

        {project.gallery.length > 0 ? (
          <section aria-labelledby="gallery-heading" className="mt-10">
            <h2 id="gallery-heading" className="mb-3 text-lg font-semibold tracking-tight">
              Gallery
            </h2>
            <GalleryLightbox images={project.gallery} title={project.title} />
          </section>
        ) : null}

        {prev || next ? (
          <nav aria-label="More projects" className="mt-16 grid gap-4 border-t pt-8 sm:grid-cols-2">
            {prev ? (
              <Link
                href={`/projects/${prev.slug}`}
                className="group rounded-2xl border bg-card p-4 outline-none transition hover:border-phase-accent focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <span className="flex items-center gap-1 text-xs text-muted-foreground">
                  <ArrowLeftIcon className="size-3.5" aria-hidden /> Previous project
                </span>
                <span className="mt-1 block font-medium break-words">{prev.title}</span>
              </Link>
            ) : (
              <span />
            )}
            {next ? (
              <Link
                href={`/projects/${next.slug}`}
                className="group rounded-2xl border bg-card p-4 text-right outline-none transition hover:border-phase-accent focus-visible:ring-3 focus-visible:ring-ring/50 sm:col-start-2"
              >
                <span className="flex items-center justify-end gap-1 text-xs text-muted-foreground">
                  Next project <ArrowRightIcon className="size-3.5" aria-hidden />
                </span>
                <span className="mt-1 block font-medium break-words">{next.title}</span>
              </Link>
            ) : null}
          </nav>
        ) : null}
      </article>
    </PublicShell>
  );
}
