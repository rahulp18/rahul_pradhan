import Link from "next/link";
import { ArrowUpRightIcon } from "lucide-react";
import { cn } from "cn";
import { ProjectPlate } from "@/components/public/project-plate";
import { techNames } from "@/db/dto";
import type { PublicProject } from "@/db/public-types";
import { safeHref } from "@/lib/safe-href";
import { ExternalLinkHint, SectionShell, TechLine } from "./section-shell";

function ProjectLinks({ project }: { project: PublicProject }) {
  const live = project.liveUrl ? safeHref(project.liveUrl) : null;
  const repo = project.repoUrl ? safeHref(project.repoUrl) : null;
  if (!live && !repo) return null;
  return (
    <div className="relative z-10 flex flex-wrap gap-x-5 gap-y-1 text-[0.9375rem]">
      {[
        { href: live, label: "Live site", of: "Live site of" },
        { href: repo, label: "Code", of: "Code for" },
      ].map((link) =>
        link.href ? (
          <a
            key={link.label}
            href={link.href}
            target="_blank"
            rel="noopener noreferrer"
            className="text-link inline-flex min-h-9 items-center gap-1"
          >
            <span aria-hidden>{link.label}</span>
            <span className="sr-only">
              {link.of} {project.title}
            </span>
            <ArrowUpRightIcon className="size-4" aria-hidden />
            <ExternalLinkHint />
          </a>
        ) : null,
      )}
    </div>
  );
}

/** The title is the link and stretches over the whole item, so the picture is clickable too. */
function ProjectTitle({ project, className }: { project: PublicProject; className?: string }) {
  return (
    <h3 className={cn("wide text-balance", className)}>
      <Link
        href={`/projects/${project.slug}`}
        className="decoration-[3px] underline-offset-[0.18em] group-hover:underline after:absolute after:inset-0 after:content-['']"
      >
        {project.title}
      </Link>
    </h3>
  );
}

function FeaturedProject({ project, index, wide }: { project: PublicProject; index: number; wide: boolean }) {
  const names = techNames(project.techStack, project.skills);
  return (
    <li className={cn("group relative", wide && "md:col-span-2 lg:grid lg:grid-cols-12 lg:items-end lg:gap-10")}>
      <ProjectPlate
        coverUrl={project.coverUrl}
        names={names}
        tone={index % 2 === 0 ? "solid" : "quiet"}
        sizes={wide ? "(min-width: 1024px) 66vw, 92vw" : "(min-width: 768px) 46vw, 92vw"}
        className={cn("aspect-[16/10] w-full print:hidden", wide && "lg:col-span-8")}
      />
      <div className={cn("mt-5 space-y-2.5", wide && "lg:col-span-4 lg:mt-0")}>
        <ProjectTitle project={project} className="text-[clamp(1.5rem,2.6vw,2.25rem)] leading-tight" />
        <p className="max-w-[56ch] text-[1.0625rem]/7">{project.summary}</p>
        <TechLine names={names} />
        <ProjectLinks project={project} />
      </div>
    </li>
  );
}

/**
 * Work. Featured projects get a picture and room; the rest are an index, one
 * line each, because a second grid of identical cards ranks nothing.
 */
export function ProjectsSection({ projects }: { projects: PublicProject[] }) {
  if (projects.length === 0) return null;
  const chosen = projects.filter((p) => p.featured);
  const featured = chosen.length > 0 ? chosen : projects.slice(0, 1);
  const rest = projects.filter((p) => !featured.includes(p));
  // An odd count opens with one full-width project, so no row is left half empty.
  const leadsWide = featured.length % 2 === 1;

  return (
    <SectionShell id="projects" title="Work">
      <ul className="grid gap-x-8 gap-y-14 md:grid-cols-2 lg:gap-x-12">
        {featured.map((project, i) => (
          <FeaturedProject key={project.id} project={project} index={i} wide={leadsWide && i === 0} />
        ))}
      </ul>

      {rest.length > 0 ? (
        <ul className="mt-16 border-t-2 border-foreground sm:mt-20">
          {rest.map((project) => (
            <li
              key={project.id}
              className="group relative grid gap-x-8 gap-y-2 border-b py-6 md:grid-cols-12 md:items-baseline print:block print:space-y-1.5 print:py-4"
            >
              <ProjectTitle project={project} className="text-2xl leading-tight md:col-span-4" />
              <p className="max-w-[56ch] text-[1.0625rem]/7 md:col-span-4">{project.summary}</p>
              <TechLine names={techNames(project.techStack, project.skills)} className="md:col-span-2" />
              <div className="md:col-span-2 md:justify-self-end print:justify-self-start">
                <ProjectLinks project={project} />
              </div>
            </li>
          ))}
        </ul>
      ) : null}
    </SectionShell>
  );
}
