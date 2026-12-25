import Image from "next/image";
import Link from "next/link";
import { ArrowUpRightIcon } from "lucide-react";
import type {
  AssistantProjectCard,
  AssistantProjectDetail,
  AssistantProjectList,
} from "@/lib/assistant-results";
import { safeHref } from "@/lib/safe-href";
import { ProjectPlate } from "@/components/public/project-plate";
import { ExternalLinkHint, Tag, TechLine } from "@/components/public/sections/section-shell";
import { EmptyResult, ResultFrame } from "./result-frame";

/** Project results, sized for a conversation: the picture shrinks, the text leads. */

function ProjectActions({ project }: { project: AssistantProjectCard }) {
  const live = project.liveUrl ? safeHref(project.liveUrl) : null;
  const repo = project.repoUrl ? safeHref(project.repoUrl) : null;
  if (!live && !repo) return null;
  return (
    <div className="relative z-10 flex flex-wrap gap-x-5 text-sm">
      {live ? (
        <a href={live} target="_blank" rel="noopener noreferrer" className="text-link inline-flex min-h-8 items-center gap-1">
          <span aria-hidden>Live site</span>
          <span className="sr-only">Live site of {project.title}</span>
          <ArrowUpRightIcon className="size-3.5" aria-hidden />
          <ExternalLinkHint />
        </a>
      ) : null}
      {repo ? (
        <a href={repo} target="_blank" rel="noopener noreferrer" className="text-link inline-flex min-h-8 items-center gap-1">
          <span aria-hidden>Code</span>
          <span className="sr-only">Code for {project.title}</span>
          <ArrowUpRightIcon className="size-3.5" aria-hidden />
          <ExternalLinkHint />
        </a>
      ) : null}
    </div>
  );
}

/** Stretches over the whole card, so the picture is clickable too. */
function ProjectLink({ project }: { project: AssistantProjectCard }) {
  return (
    <Link
      href={`/projects/${project.slug}`}
      className="decoration-2 underline-offset-4 group-hover:underline after:absolute after:inset-0 after:content-['']"
    >
      {project.title}
    </Link>
  );
}

function CompactProjectCard({ project }: { project: AssistantProjectCard }) {
  return (
    <li className="group relative flex gap-4 py-4 first:pt-0 last:pb-0">
      <ProjectPlate
        coverUrl={project.coverUrl}
        names={project.tech}
        sizes="128px"
        className="hidden aspect-[4/3] w-32 shrink-0 self-start sm:block"
      />
      <div className="min-w-0 flex-1 space-y-1.5">
        <h3 className="wide text-lg leading-tight">
          <ProjectLink project={project} />
        </h3>
        <p className="line-clamp-2 text-[0.9375rem]/6 break-words">{project.summary}</p>
        <TechLine names={project.tech.slice(0, 5)} className="text-sm" />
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
      meta={shown < result.total ? `${shown} of ${result.total}` : undefined}
      more="/classic#projects"
      moreLabel="See all the work"
    >
      <ul className="divide-y rounded-lg bg-card p-4">
        {result.projects.map((project) => (
          <CompactProjectCard key={project.slug} project={project} />
        ))}
      </ul>
    </ResultFrame>
  );
}

export function ProjectDetailResult({ project }: { project: AssistantProjectDetail }) {
  return (
    <article className="group relative overflow-hidden rounded-lg bg-card">
      <ProjectPlate
        coverUrl={project.coverUrl}
        names={project.tech}
        sizes="(min-width: 768px) 640px, 100vw"
        className="aspect-[2/1] w-full rounded-none"
      />
      <div className="space-y-3 p-5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <h2 className="wide text-2xl leading-tight">
            <ProjectLink project={project} />
          </h2>
          {project.featured ? <Tag>Featured</Tag> : null}
        </div>
        {project.period ? <p className="text-sm text-muted-foreground">{project.period}</p> : null}
        <p className="break-words">{project.summary}</p>
        {project.description ? (
          <p className="line-clamp-4 text-[0.9375rem]/6 break-words text-muted-foreground">{project.description}</p>
        ) : null}
        <TechLine names={project.tech.slice(0, 8)} />
        {project.gallery.length > 0 ? (
          <ul aria-label={`Images from ${project.title}`} className="flex gap-2 overflow-x-auto pb-1">
            {project.gallery.slice(0, 6).map((image) => (
              <li key={image.url} className="relative h-16 w-24 shrink-0 overflow-hidden rounded-md bg-muted">
                <Image src={image.url} alt={image.alt} fill sizes="96px" unoptimized className="object-cover" />
              </li>
            ))}
          </ul>
        ) : null}
        <ProjectActions project={project} />
      </div>
    </article>
  );
}
