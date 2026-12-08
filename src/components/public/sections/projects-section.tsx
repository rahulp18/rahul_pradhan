import type { CSSProperties } from "react";
import { safeHref } from "@/lib/safe-href";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRightIcon, CodeIcon, StarIcon } from "lucide-react";
import type { PublicProject } from "@/db/public-types";
import { AccentBadge, CornerTicks, ExternalLinkHint, SectionShell, TechChips } from "./section-shell";

const actionLink =
  "inline-flex min-h-10 items-center gap-1.5 rounded-full border border-border/80 bg-card/70 px-3.5 text-xs font-medium backdrop-blur-sm transition duration-300 hover:-translate-y-0.5 hover:border-phase-accent/40 hover:text-phase-accent focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none";

/** Placeholder art for a project with no cover: accent light pool over the grid. */
function CoverFallback() {
  return (
    <div
      aria-hidden
      className="bg-grid size-full"
      style={{ "--grid-size": "32px", "--grid-mask": "none" } as CSSProperties}
    >
      <div className="size-full bg-[radial-gradient(circle_at_30%_20%,var(--phase-glow),transparent_65%)]" />
    </div>
  );
}

function ProjectLinks({ project }: { project: PublicProject }) {
  if (!project.repoUrl && !project.liveUrl) return null;
  return (
    <div className="relative z-10 flex flex-wrap gap-2 print:hidden">
      {project.liveUrl ? (
        <a
          href={safeHref(project.liveUrl) ?? undefined}
          target="_blank"
          rel="noopener noreferrer"
          className={actionLink}
        >
          Live <ArrowUpRightIcon className="size-3.5" aria-hidden />
          <span className="sr-only"> demo of {project.title}</span>
          <ExternalLinkHint />
        </a>
      ) : null}
      {project.repoUrl ? (
        <a
          href={safeHref(project.repoUrl) ?? undefined}
          target="_blank"
          rel="noopener noreferrer"
          className={actionLink}
        >
          <CodeIcon className="size-3.5" aria-hidden /> Code
          <span className="sr-only"> repository of {project.title}</span>
          <ExternalLinkHint />
        </a>
      ) : null}
    </div>
  );
}

/**
 * Wide lead card: image on one side, the case for the project on the other.
 * One project reading at twice the size is what gives the grid a focal point
 * instead of nine equal tiles competing for attention.
 */
function SpotlightCard({ project, index }: { project: PublicProject; index: number }) {
  return (
    <article className="panel lift sheen group relative overflow-hidden lg:grid lg:grid-cols-[1.15fr_1fr]">
      <CornerTicks className="[--tick-inset:0.875rem] [--tick-len:12px]" />
      <div className="relative aspect-[16/10] overflow-hidden bg-phase-accent-soft lg:aspect-auto lg:h-full">
        {project.coverUrl ? (
          <Image
            src={project.coverUrl}
            alt=""
            fill
            sizes="(min-width: 1024px) 620px, 100vw"
            unoptimized
            className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
          />
        ) : (
          <CoverFallback />
        )}
        <div
          aria-hidden
          className="absolute inset-0 bg-gradient-to-t from-card/80 via-card/10 to-transparent lg:bg-gradient-to-r lg:from-transparent lg:via-transparent lg:to-card/80"
        />
        <span className="absolute top-4 left-4">
          <AccentBadge className="bg-card/90 px-2.5 py-1 backdrop-blur-sm">
            <StarIcon className="size-3" aria-hidden />
            Featured
          </AccentBadge>
        </span>
      </div>

      <div className="flex flex-col gap-4 p-6 sm:p-8 lg:justify-center">
        <span aria-hidden className="index-tag">
          {String(index).padStart(2, "0")}
        </span>
        <h3 className="display text-2xl text-balance sm:text-3xl">
          <Link href={`/projects/${project.slug}`} className="outline-none after:absolute after:inset-0 after:content-['']">
            {project.title}
          </Link>
        </h3>
        <p className="text-sm/7 break-words text-muted-foreground sm:text-base/7">{project.summary}</p>
        <TechChips
          skills={project.skills}
          techStack={project.techStack}
          max={6}
          label={`Skills and technologies for ${project.title}`}
        />
        <div className="mt-1 flex flex-wrap items-center gap-3">
          <span aria-hidden className="inline-flex items-center gap-1.5 text-sm font-medium text-phase-accent">
            Read the case study
            <ArrowUpRightIcon
              className="size-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
              aria-hidden
            />
          </span>
        </div>
        <ProjectLinks project={project} />
      </div>
    </article>
  );
}

export function ProjectCard({ project, index }: { project: PublicProject; index?: number }) {
  return (
    <li className="panel lift sheen group relative flex flex-col overflow-hidden">
      <div className="relative aspect-video w-full overflow-hidden bg-phase-accent-soft">
        {project.coverUrl ? (
          <Image
            src={project.coverUrl}
            alt=""
            fill
            sizes="(min-width: 1024px) 380px, (min-width: 640px) 45vw, 90vw"
            unoptimized
            className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]"
          />
        ) : (
          <CoverFallback />
        )}
        <div
          aria-hidden
          className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-card to-transparent"
        />
        {project.featured ? (
          <span className="absolute top-3 left-3">
            <AccentBadge className="bg-card/90 backdrop-blur-sm">
              <StarIcon className="size-3" aria-hidden />
              Featured
            </AccentBadge>
          </span>
        ) : null}
      </div>

      <div className="relative flex flex-1 flex-col gap-3 p-5 sm:p-6">
        {index !== undefined ? (
          <span aria-hidden className="index-tag opacity-70">
            {String(index).padStart(2, "0")}
          </span>
        ) : null}
        <h3 className="flex items-start justify-between gap-3 text-lg font-semibold tracking-tight">
          <Link
            href={`/projects/${project.slug}`}
            className="min-w-0 outline-none after:absolute after:inset-0 after:content-['']"
          >
            {project.title}
          </Link>
          <ArrowUpRightIcon
            aria-hidden
            className="mt-1 size-4 shrink-0 text-muted-foreground opacity-0 transition duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-phase-accent group-hover:opacity-100 group-focus-within:opacity-100"
          />
        </h3>
        <p className="text-sm/6 break-words text-muted-foreground">{project.summary}</p>
        <div className="mt-auto space-y-3 pt-2">
          <TechChips
            skills={project.skills}
            techStack={project.techStack}
            max={4}
            label={`Skills and technologies for ${project.title}`}
          />
          <ProjectLinks project={project} />
        </div>
      </div>
    </li>
  );
}

export function ProjectsSection({ projects }: { projects: PublicProject[] }) {
  if (projects.length === 0) return null;

  // The spotlight only earns its size when there is a grid left behind it.
  const lead = projects.length >= 3 ? (projects.find((p) => p.featured) ?? null) : null;
  const rest = lead ? projects.filter((p) => p.id !== lead.id) : projects;

  return (
    <SectionShell
      id="projects"
      index="01"
      eyebrow="Selected work"
      title="Projects"
      lead="A few things worth opening up - what they do, how they were built, and where the code lives."
      meta={`${projects.length} ${projects.length === 1 ? "project" : "projects"}`}
    >
      <div className="space-y-6 sm:space-y-8">
        {lead ? (
          <div className="reveal-item">
            <SpotlightCard project={lead} index={1} />
          </div>
        ) : null}
        {rest.length > 0 ? (
          <ul className="stagger grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {rest.map((p, i) => (
              <ProjectCard key={p.id} project={p} index={lead ? i + 2 : i + 1} />
            ))}
          </ul>
        ) : null}
      </div>
    </SectionShell>
  );
}
