import Image from "next/image";
import Link from "next/link";
import { ArrowRightIcon, ArrowUpRightIcon, CodeIcon } from "lucide-react";
import type { PublicProject } from "@/db/public-types";
import { safeHref } from "@/lib/safe-href";
import { ChipList, ExternalLinkHint } from "@/components/public/sections/section-shell";
import { ClassicLink, PanelStack } from "./panel-parts";

const MAX_PROJECTS = 4;
const small =
  "inline-flex min-h-11 items-center gap-1 rounded-full border px-3.5 text-xs font-medium outline-none transition hover:border-phase-accent hover:text-phase-accent focus-visible:ring-3 focus-visible:ring-ring/50";

/** Featured first, padded with the other projects up to four. */
export function pickProjects(featured: PublicProject[], all: PublicProject[]): PublicProject[] {
  const picked = featured.slice(0, MAX_PROJECTS);
  for (const p of all) {
    if (picked.length >= MAX_PROJECTS) break;
    if (!picked.some((x) => x.id === p.id)) picked.push(p);
  }
  return picked;
}

export function ProjectsPanel({ featured, projects }: { featured: PublicProject[]; projects: PublicProject[] }) {
  const shown = pickProjects(featured, projects);
  return (
    <PanelStack>
      <ul className="space-y-4">
        {shown.map((p) => (
          <li key={p.id} className="overflow-hidden rounded-2xl border bg-card">
            <div className="relative aspect-video w-full bg-phase-accent-soft">
              {p.coverUrl ? (
                <Image
                  src={p.coverUrl}
                  alt=""
                  fill
                  sizes="(min-width: 1024px) 440px, 90vw"
                  unoptimized
                  className="object-cover"
                />
              ) : (
                <div
                  aria-hidden
                  className="size-full bg-[radial-gradient(circle_at_30%_20%,var(--phase-glow),transparent_70%)]"
                />
              )}
            </div>
            <div className="space-y-3 p-4">
              <h3 className="font-semibold tracking-tight break-words">{p.title}</h3>
              <p className="text-sm leading-6 text-muted-foreground break-words">{p.summary}</p>
              <ChipList items={p.techStack} max={5} label={`Technologies for ${p.title}`} />
              <div className="flex flex-wrap gap-2">
                <Link
                  href={`/projects/${p.slug}`}
                  className={`${small} border-transparent bg-primary text-primary-foreground hover:border-transparent hover:text-primary-foreground hover:opacity-90`}
                >
                  Case study
                  <span className="sr-only"> for {p.title}</span>
                  <ArrowRightIcon className="size-3.5" aria-hidden />
                </Link>
                {p.liveUrl ? (
                  <a href={safeHref(p.liveUrl) ?? undefined} target="_blank" rel="noopener noreferrer" className={small}>
                    Live <ArrowUpRightIcon className="size-3.5" aria-hidden />
                    <span className="sr-only"> demo of {p.title}</span>
                    <ExternalLinkHint />
                  </a>
                ) : null}
                {p.repoUrl ? (
                  <a href={safeHref(p.repoUrl) ?? undefined} target="_blank" rel="noopener noreferrer" className={small}>
                    <CodeIcon className="size-3.5" aria-hidden /> Code
                    <span className="sr-only"> repository of {p.title}</span>
                    <ExternalLinkHint />
                  </a>
                ) : null}
              </div>
            </div>
          </li>
        ))}
      </ul>
      <p>
        <Link
          href="/classic#projects"
          className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium outline-none hover:text-phase-accent focus-visible:rounded-sm focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          All {projects.length} projects
          <ArrowRightIcon className="size-4" aria-hidden />
        </Link>
      </p>
      <ClassicLink section="projects" />
    </PanelStack>
  );
}
