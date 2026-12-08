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
import { CornerTicks, ExternalLinkHint, TechChips } from "@/components/public/sections/section-shell";
import type { CSSProperties } from "react";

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
  "inline-flex min-h-11 items-center gap-1.5 rounded-full border border-border bg-card/70 px-4 text-sm font-medium backdrop-blur-sm outline-none transition duration-300 hover:-translate-y-0.5 hover:border-phase-accent/40 hover:text-phase-accent hover:shadow-[var(--elev-2)] focus-visible:ring-3 focus-visible:ring-ring/50";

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
      {/* The case study is the one page a reader reaches *from* the portfolio,
          so it inherits the same kit: serif display title, aurora canvas,
          panel surfaces and the same entrance cascade. Dropping to plain
          bordered boxes here is what used to make the click feel like leaving
          the site. */}
      <article className="bg-grain relative isolate mx-auto w-full max-w-4xl px-5 py-10 sm:px-8 sm:py-16">
        <div aria-hidden className="aurora -z-20 opacity-70" />
        <Link
          href="/#projects"
          data-enter
          style={{ "--enter-i": 0 } as CSSProperties}
          className="group inline-flex min-h-11 items-center gap-1.5 rounded-full text-sm text-muted-foreground outline-none transition-colors hover:text-phase-accent focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <ArrowLeftIcon
            className="size-4 transition-transform duration-300 group-hover:-translate-x-0.5"
            aria-hidden
          />
          All projects
        </Link>

        <header className="mt-4 space-y-4">
          {project.featured ? (
            <p
              data-enter
              style={{ "--enter-i": 1 } as CSSProperties}
              className="mono-data inline-flex items-center gap-1.5 rounded-md border border-phase-accent/25 bg-phase-accent-soft/70 px-2 py-0.5 text-[0.6875rem] font-medium text-phase-accent"
            >
              <StarIcon className="size-3" aria-hidden />
              Featured project
            </p>
          ) : null}
          <h1
            data-enter
            style={{ "--enter-i": 2 } as CSSProperties}
            className="display text-[clamp(2rem,6vw,3.5rem)] text-balance"
          >
            <span className="text-gradient">{project.title}</span>
          </h1>
          <p
            data-enter
            style={{ "--enter-i": 3 } as CSSProperties}
            className="max-w-2xl text-lg text-muted-foreground text-pretty"
          >
            {project.summary}
          </p>
          {dates ? (
            <p data-enter style={{ "--enter-i": 4 } as CSSProperties} className="eyebrow text-muted-foreground">
              {dates}
            </p>
          ) : null}
          {project.liveUrl || project.repoUrl ? (
            <div
              data-enter
              style={{ "--enter-i": 5 } as CSSProperties}
              className="flex flex-wrap gap-3 pt-1 print:hidden"
            >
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
          <div
            data-enter="portrait"
            style={{ "--enter-i": 4 } as CSSProperties}
            className="panel relative mt-8 aspect-video w-full overflow-hidden bg-muted shadow-[var(--elev-3)]"
          >
            <CornerTicks className="[--tick-inset:0.875rem] [--tick-len:12px]" />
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

        {project.description ? (
          <div className="reveal-item mt-10">
            <Markdown topLevel={2} className="text-base/7">
              {project.description}
            </Markdown>
          </div>
        ) : null}

        {project.techStack.length > 0 || project.skills.length > 0 ? (
          <section aria-labelledby="stack-heading" className="reveal-item mt-10">
            <h2 id="stack-heading" className="display mb-4 text-xl">
              Built with
            </h2>
            <hr className="rule mb-4" />
            <TechChips
              skills={project.skills}
              techStack={project.techStack}
              label={`Skills and technologies for ${project.title}`}
            />
          </section>
        ) : null}

        {project.gallery.length > 0 ? (
          <section aria-labelledby="gallery-heading" className="reveal-item mt-10">
            <h2 id="gallery-heading" className="display mb-4 text-xl">
              Gallery
            </h2>
            <hr className="rule mb-4" />
            <GalleryLightbox images={project.gallery} title={project.title} />
          </section>
        ) : null}

        {prev || next ? (
          <nav aria-label="More projects" className="reveal-item stagger mt-16 grid gap-4 border-t border-border/70 pt-8 sm:grid-cols-2">
            {prev ? (
              <Link
                href={`/projects/${prev.slug}`}
                className="panel lift group relative p-5 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <span className="eyebrow flex items-center gap-1.5 text-muted-foreground">
                  <ArrowLeftIcon
                    className="size-3.5 transition-transform duration-300 group-hover:-translate-x-0.5"
                    aria-hidden
                  />{" "}
                  Previous
                </span>
                <span className="mt-1 block font-medium break-words">{prev.title}</span>
              </Link>
            ) : (
              <span />
            )}
            {next ? (
              <Link
                href={`/projects/${next.slug}`}
                className="panel lift group relative p-5 text-right outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:col-start-2"
              >
                <span className="eyebrow flex items-center justify-end gap-1.5 text-muted-foreground">
                  Next{" "}
                  <ArrowRightIcon
                    className="size-3.5 transition-transform duration-300 group-hover:translate-x-0.5"
                    aria-hidden
                  />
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
