import type { CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRightIcon, CodeIcon, StarIcon } from "lucide-react";
import { cn } from "cn";
import type {
  AssistantProjectCard,
  AssistantProjectDetail,
  AssistantProjectList,
} from "@/lib/assistant-results";
import { safeHref } from "@/lib/safe-href";
import { AccentBadge, CornerTicks, ExternalLinkHint } from "@/components/public/sections/section-shell";
import { EmptyResult, ResultFrame } from "./result-frame";

/**
 * Project cards, sized for a conversation.
 *
 * The written portfolio draws projects three to a row with a 16:9 cover. In a
 * reading column that same card becomes a poster and pushes the answer off the
 * screen, so here the cover shrinks to a square plate beside the text and the
 * summary is clamped. Same surface, same registration ticks, same hover
 * behaviour - a different aspect ratio, because the container is different.
 */

const actionLink =
  "relative z-10 inline-flex min-h-8 items-center gap-1.5 rounded-full border border-border/80 bg-card/70 px-2.5 text-[0.6875rem] font-medium backdrop-blur-sm transition duration-300 hover:-translate-y-0.5 hover:border-phase-accent/40 hover:text-phase-accent focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none";

function CoverFallback({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn("bg-grid size-full", className)}
      style={{ "--grid-size": "22px", "--grid-mask": "none" } as CSSProperties}
    >
      <div className="size-full bg-[radial-gradient(circle_at_30%_20%,var(--phase-glow),transparent_65%)]" />
    </div>
  );
}

/** Technology tags. Mono, because a stack is a list of identifiers. */
export function TechTags({ tech, max = 5 }: { tech: string[]; max?: number }) {
  if (tech.length === 0) return null;
  const shown = tech.slice(0, max);
  const hidden = tech.length - shown.length;
  return (
    <ul className="flex flex-wrap gap-1.5">
      {shown.map((t) => (
        <li
          key={t}
          className="mono-data rounded-md border border-border/70 bg-card/70 px-1.5 py-0.5 text-[0.625rem] text-muted-foreground"
        >
          {t}
        </li>
      ))}
      {hidden > 0 ? (
        <li className="mono-data px-1 py-0.5 text-[0.625rem] text-muted-foreground/70">
          <span aria-hidden>+{hidden}</span>
          <span className="sr-only">and {hidden} more</span>
        </li>
      ) : null}
    </ul>
  );
}

function ProjectActions({ project }: { project: AssistantProjectCard }) {
  const live = project.liveUrl ? safeHref(project.liveUrl) : null;
  const repo = project.repoUrl ? safeHref(project.repoUrl) : null;
  if (!live && !repo) return null;
  return (
    <div className="flex flex-wrap gap-1.5">
      {live ? (
        <a href={live} target="_blank" rel="noopener noreferrer" className={actionLink}>
          Live
          <ArrowUpRightIcon className="size-3" aria-hidden />
          <span className="sr-only"> demo of {project.title}</span>
          <ExternalLinkHint />
        </a>
      ) : null}
      {repo ? (
        <a href={repo} target="_blank" rel="noopener noreferrer" className={actionLink}>
          <CodeIcon className="size-3" aria-hidden /> Code
          <span className="sr-only"> repository of {project.title}</span>
          <ExternalLinkHint />
        </a>
      ) : null}
    </div>
  );
}

function CompactProjectCard({ project }: { project: AssistantProjectCard }) {
  return (
    <li className="panel lift sheen group relative flex gap-3 overflow-hidden p-3 sm:gap-4 sm:p-4">
      <CornerTicks className="[--tick-inset:0.5rem] [--tick-len:8px]" />

      <div className="relative size-16 shrink-0 overflow-hidden rounded-xl bg-phase-accent-soft ring-1 ring-border/70 ring-inset sm:size-20">
        {project.coverUrl ? (
          <Image
            src={project.coverUrl}
            alt=""
            fill
            sizes="80px"
            unoptimized
            className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]"
          />
        ) : (
          <CoverFallback />
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex min-w-0 items-start justify-between gap-2">
          <h4 className="min-w-0 text-sm font-semibold tracking-tight sm:text-base">
            <Link
              href={`/projects/${project.slug}`}
              className="outline-none after:absolute after:inset-0 after:content-['']"
            >
              {project.title}
            </Link>
          </h4>
          {project.featured ? (
            <AccentBadge className="shrink-0">
              <StarIcon className="size-2.5" aria-hidden />
              Featured
            </AccentBadge>
          ) : null}
        </div>

        {project.period ? (
          <p className="mono-data -mt-1 text-[0.625rem] tracking-wide text-muted-foreground/70 uppercase">
            {project.period}
          </p>
        ) : null}

        <p className="line-clamp-2 text-[0.8125rem]/6 break-words text-muted-foreground">
          {project.summary}
        </p>

        <TechTags tech={project.tech} max={4} />
        <ProjectActions project={project} />
      </div>
    </li>
  );
}

export function ProjectListResult({ result }: { result: AssistantProjectList }) {
  if (result.projects.length === 0) {
    return <EmptyResult>No project matched that. The full list is on the portfolio page.</EmptyResult>;
  }
  const shown = result.projects.length;
  return (
    <ResultFrame
      label="Projects"
      meta={shown < result.total ? `${shown} of ${result.total}` : `${result.total}`}
      more="/classic#projects"
      moreLabel="All projects"
    >
      <ul className="flex flex-col gap-2.5">
        {result.projects.map((project) => (
          <CompactProjectCard key={project.slug} project={project} />
        ))}
      </ul>
    </ResultFrame>
  );
}

export function ProjectDetailResult({ project }: { project: AssistantProjectDetail }) {
  return (
    <ResultFrame
      label="Case study"
      meta={project.period || undefined}
      more={`/projects/${project.slug}`}
      moreLabel="Read the full case study"
    >
      <article className="panel lift sheen group relative overflow-hidden">
        <CornerTicks className="[--tick-inset:0.75rem] [--tick-len:10px]" />

        <div className="relative aspect-[16/9] w-full overflow-hidden bg-phase-accent-soft">
          {project.coverUrl ? (
            <Image
              src={project.coverUrl}
              alt=""
              fill
              sizes="(min-width: 768px) 640px, 100vw"
              unoptimized
              className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
            />
          ) : (
            <CoverFallback />
          )}
          <div
            aria-hidden
            className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-card to-transparent"
          />
          {project.featured ? (
            <span className="absolute top-3 left-3">
              <AccentBadge className="bg-card/90 backdrop-blur-sm">
                <StarIcon className="size-2.5" aria-hidden />
                Featured
              </AccentBadge>
            </span>
          ) : null}
        </div>

        <div className="flex flex-col gap-3 p-4 sm:p-5">
          <h4 className="display text-xl text-balance sm:text-2xl">
            <Link
              href={`/projects/${project.slug}`}
              className="outline-none after:absolute after:inset-0 after:content-['']"
            >
              {project.title}
            </Link>
          </h4>
          <p className="text-sm/6 break-words text-muted-foreground">{project.summary}</p>
          {project.description ? (
            <p className="line-clamp-4 text-sm/6 break-words text-muted-foreground/90">
              {project.description}
            </p>
          ) : null}
          <TechTags tech={project.tech} max={8} />

          {project.gallery.length > 0 ? (
            <ul aria-label={`Images from ${project.title}`} className="flex gap-2 overflow-x-auto pb-1">
              {project.gallery.slice(0, 6).map((image) => (
                <li
                  key={image.url}
                  className="relative size-14 shrink-0 overflow-hidden rounded-lg bg-phase-accent-soft ring-1 ring-border/70 ring-inset"
                >
                  <Image
                    src={image.url}
                    alt={image.alt}
                    fill
                    sizes="56px"
                    unoptimized
                    className="object-cover"
                  />
                </li>
              ))}
            </ul>
          ) : null}

          <ProjectActions project={project} />
        </div>
      </article>
    </ResultFrame>
  );
}
