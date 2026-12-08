import { safeHref } from "@/lib/safe-href";
import Image from "next/image";
import { ArrowUpRightIcon } from "lucide-react";
import type { PublicExperience } from "@/db/public-types";
import { durationLabel, formatRange } from "@/lib/format";
import { Markdown } from "@/components/public/markdown";
import { AccentBadge, ExternalLinkHint, LogoTile, Monogram, SectionShell, TechChips } from "./section-shell";

function typeLabel(t: string): string {
  const words = t.replace(/[-_]/g, " ");
  return t === "full_time" || t === "part_time"
    ? words.replace(" ", "-").replace(/^\w/, (c) => c.toUpperCase())
    : words.replace(/^\w/, (c) => c.toUpperCase());
}

/**
 * Career timeline.
 *
 * The company logo *is* the timeline node - it sits centred on the spine
 * instead of a generic dot, so the rail itself carries brand recognition and
 * the eye can scan employers without reading a word.
 */
export function ExperienceSection({
  experiences,
  generatedAt,
}: {
  experiences: PublicExperience[];
  generatedAt: string;
}) {
  if (experiences.length === 0) return null;
  return (
    <SectionShell
      id="experience"
      index="02"
      eyebrow="Career"
      title="Experience"
      lead="Roles, the problems they put in front of me, and what shipped."
      meta={`${experiences.length} ${experiences.length === 1 ? "role" : "roles"}`}
    >
      <ol className="stagger relative space-y-6 sm:space-y-8">
        <span aria-hidden className="spine left-[1.375rem] sm:left-[1.75rem]" />

        {experiences.map((e) => {
          const duration = durationLabel(e.startDate, e.endDate, generatedAt);
          const current = e.endDate === null;
          return (
            <li key={e.id} className="reveal-item relative pl-16 sm:pl-[5.25rem]">
              <span
                aria-hidden
                className="absolute top-6 left-0 grid size-11 place-items-center sm:size-14"
              >
                {current ? (
                  <span className="absolute inset-0 animate-ping rounded-xl bg-phase-accent/15 [animation-duration:3s]" />
                ) : null}
                {e.logoUrl ? (
                  <LogoTile className="relative size-11 sm:size-14">
                    <Image
                      src={e.logoUrl}
                      alt=""
                      width={56}
                      height={56}
                      sizes="56px"
                      unoptimized
                      className="size-full rounded-lg object-contain"
                    />
                  </LogoTile>
                ) : (
                  <Monogram name={e.company} className="relative size-11 text-sm sm:size-14 sm:text-base" />
                )}
              </span>

              <article className="panel lift sheen relative p-5 sm:p-7">
                <div className="relative flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <h3 className="text-lg font-semibold tracking-tight text-balance sm:text-xl">{e.role}</h3>
                    <p className="mt-1.5 text-sm text-muted-foreground">
                      {e.companyUrl ? (
                        <a
                          href={safeHref(e.companyUrl) ?? undefined}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="group inline-flex items-center gap-1 font-medium text-foreground underline decoration-border underline-offset-4 transition-colors hover:text-phase-accent hover:decoration-phase-accent focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                        >
                          {e.company}
                          <ArrowUpRightIcon
                            className="size-3.5 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                            aria-hidden
                          />
                          <ExternalLinkHint />
                        </a>
                      ) : (
                        <span className="font-medium text-foreground">{e.company}</span>
                      )}
                      <span aria-hidden> · </span>
                      <span>{typeLabel(e.employmentType)}</span>
                      {e.location ? (
                        <>
                          <span aria-hidden> · </span>
                          <span>{e.location}</span>
                        </>
                      ) : null}
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2 sm:flex-col sm:items-end sm:gap-1.5">
                    <time dateTime={e.startDate} className="eyebrow whitespace-nowrap text-muted-foreground">
                      {formatRange(e.startDate, e.endDate)}
                    </time>
                    <div className="flex flex-wrap items-center gap-2">
                      {duration ? (
                        <span className="mono-data rounded-md bg-muted px-2 py-0.5 text-[0.6875rem] text-muted-foreground">
                          {duration}
                        </span>
                      ) : null}
                      {e.isRemote ? <AccentBadge>Remote</AccentBadge> : null}
                      {current ? (
                        <AccentBadge>
                          <span className="size-1.5 rounded-full bg-phase-accent" aria-hidden />
                          Current
                        </AccentBadge>
                      ) : null}
                    </div>
                  </div>
                </div>

                {e.description ||
                e.highlights.length > 0 ||
                e.techStack.length > 0 ||
                e.skills.length > 0 ? (
                  <div className="relative mt-5 space-y-5 border-t border-border/70 pt-5">
                    {e.description ? <Markdown className="text-sm/7">{e.description}</Markdown> : null}

                    {e.highlights.length > 0 ? (
                      <ul className="space-y-2.5">
                        {e.highlights.map((h) => (
                          <li key={h} className="flex gap-3 text-sm/7 text-muted-foreground">
                            <span
                              aria-hidden
                              className="mt-[0.6875rem] size-1.5 shrink-0 rotate-45 rounded-[1px] bg-phase-accent"
                            />
                            <span className="min-w-0 break-words">{h}</span>
                          </li>
                        ))}
                      </ul>
                    ) : null}

                    <TechChips
                      skills={e.skills}
                      techStack={e.techStack}
                      label={`Skills and technologies used at ${e.company}`}
                    />
                  </div>
                ) : null}
              </article>
            </li>
          );
        })}
      </ol>
    </SectionShell>
  );
}
