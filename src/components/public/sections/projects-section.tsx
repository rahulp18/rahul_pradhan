import { safeHref } from "@/lib/safe-href";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRightIcon, CodeIcon, StarIcon } from "lucide-react";
import type { PublicProject } from "@/db/public-types";
import { ChipList, ExternalLinkHint, SectionShell } from "./section-shell";

export function ProjectCard({ project }: { project: PublicProject }) {
  return (
    <li className="group relative flex flex-col overflow-hidden rounded-2xl border bg-card shadow-xs transition hover:-translate-y-1 hover:shadow-lg focus-within:ring-3 focus-within:ring-ring/50">
      <div className="relative aspect-video w-full overflow-hidden bg-phase-accent-soft">
        {project.coverUrl ? (
          <Image
            src={project.coverUrl}
            alt=""
            fill
            sizes="(min-width: 1024px) 320px, (min-width: 640px) 45vw, 90vw"
            unoptimized
            className="object-cover transition duration-500 group-hover:scale-105"
          />
        ) : (
          <div
            aria-hidden
            className="size-full bg-[radial-gradient(circle_at_30%_20%,var(--phase-glow),transparent_70%)]"
          />
        )}
        {project.featured ? (
          <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full bg-background/90 px-2.5 py-1 text-xs font-medium text-phase-accent shadow-sm backdrop-blur">
            <StarIcon className="size-3" aria-hidden />
            Featured
          </span>
        ) : null}
      </div>
      <div className="flex flex-1 flex-col gap-3 p-5">
        <h3 className="text-lg font-semibold tracking-tight">
          <Link
            href={`/projects/${project.slug}`}
            className="outline-none after:absolute after:inset-0 after:content-['']"
          >
            {project.title}
          </Link>
        </h3>
        <p className="text-sm leading-6 text-muted-foreground break-words">{project.summary}</p>
        <div className="mt-auto space-y-3 pt-1">
          <ChipList items={project.techStack} max={5} label={`Technologies for ${project.title}`} />
          {project.repoUrl || project.liveUrl ? (
            <div className="relative z-10 flex flex-wrap gap-2 print:hidden">
              {project.liveUrl ? (
                <a
                  href={safeHref(project.liveUrl) ?? undefined}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center gap-1 rounded-full border px-3.5 text-xs font-medium transition hover:border-phase-accent hover:text-phase-accent focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none sm:min-h-9"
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
                  className="inline-flex min-h-11 items-center gap-1 rounded-full border px-3.5 text-xs font-medium transition hover:border-phase-accent hover:text-phase-accent focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none sm:min-h-9"
                >
                  <CodeIcon className="size-3.5" aria-hidden /> Code
                  <span className="sr-only"> repository of {project.title}</span>
                  <ExternalLinkHint />
                </a>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </li>
  );
}

export function ProjectsSection({ projects }: { projects: PublicProject[] }) {
  if (projects.length === 0) return null;
  return (
    <SectionShell id="projects" eyebrow="Selected work" title="Projects">
      <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {projects.map((p) => (
          <ProjectCard key={p.id} project={p} />
        ))}
      </ul>
    </SectionShell>
  );
}
