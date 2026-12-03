import { safeHref } from "@/lib/safe-href";
import Image from "next/image";
import type { PublicExperience } from "@/db/public-types";
import { durationLabel, formatRange } from "@/lib/format";
import { Markdown } from "@/components/public/markdown";
import { ChipList, ExternalLinkHint, Monogram, SectionShell } from "./section-shell";

function typeLabel(t: string): string {
  const words = t.replace(/[-_]/g, " ");
  return t === "full_time" || t === "part_time"
    ? words.replace(" ", "-").replace(/^\w/, (c) => c.toUpperCase())
    : words.replace(/^\w/, (c) => c.toUpperCase());
}

export function ExperienceSection({
  experiences,
  generatedAt,
}: {
  experiences: PublicExperience[];
  generatedAt: string;
}) {
  if (experiences.length === 0) return null;
  return (
    <SectionShell id="experience" eyebrow="Career" title="Experience">
      <ol className="relative space-y-10 border-l border-border pl-6 sm:pl-8">
        {experiences.map((e) => {
          const duration = durationLabel(e.startDate, e.endDate, generatedAt);
          return (
            <li key={e.id} className="relative">
              <span
                aria-hidden
                className="absolute -left-[calc(1.5rem+5px)] top-2 size-2.5 rounded-full bg-phase-accent ring-4 ring-background sm:-left-[calc(2rem+5px)]"
              />
              <div className="flex items-start gap-4">
                {e.logoUrl ? (
                  <Image
                    src={e.logoUrl}
                    alt=""
                    width={48}
                    height={48}
                    sizes="48px"
                    unoptimized
                    className="size-12 shrink-0 rounded-xl border bg-card object-contain p-1"
                  />
                ) : (
                  <Monogram name={e.company} className="size-12 text-sm" />
                )}
                <div className="min-w-0 flex-1">
                  <h3 className="text-lg font-semibold tracking-tight">{e.role}</h3>
                  <p className="text-muted-foreground">
                    {e.companyUrl ? (
                      <a
                        href={safeHref(e.companyUrl) ?? undefined}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-medium text-foreground underline decoration-border underline-offset-4 hover:text-phase-accent hover:decoration-phase-accent focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                      >
                        {e.company}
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
                  <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                    <time dateTime={e.startDate}>{formatRange(e.startDate, e.endDate)}</time>
                    {duration ? <span aria-hidden>·</span> : null}
                    {duration ? <span>{duration}</span> : null}
                    {e.isRemote ? (
                      <span className="rounded-full bg-phase-accent-soft px-2 py-0.5 text-xs font-medium text-phase-accent">
                        Remote
                      </span>
                    ) : null}
                  </p>
                </div>
              </div>
              <div className="mt-4 space-y-4 sm:pl-16">
                {e.description ? <Markdown>{e.description}</Markdown> : null}
                {e.highlights.length > 0 ? (
                  <ul className="ml-5 list-disc space-y-1.5 text-muted-foreground marker:text-phase-accent">
                    {e.highlights.map((h) => (
                      <li key={h} className="pl-1 leading-7 break-words">
                        {h}
                      </li>
                    ))}
                  </ul>
                ) : null}
                <ChipList items={e.techStack} label={`Technologies used at ${e.company}`} />
              </div>
            </li>
          );
        })}
      </ol>
    </SectionShell>
  );
}
