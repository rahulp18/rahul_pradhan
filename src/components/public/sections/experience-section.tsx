import type { CSSProperties } from "react";
import Image from "next/image";
import { ArrowUpRightIcon } from "lucide-react";
import { cn } from "cn";
import { Markdown } from "@/components/public/markdown";
import { techNames } from "@/db/dto";
import type { PublicEducation, PublicExperience } from "@/db/public-types";
import { durationLabel, formatRange } from "@/lib/format";
import { careerSpans, yearsOfExperience } from "@/lib/portfolio-stats";
import { safeHref } from "@/lib/safe-href";
import { ExternalLinkHint, LogoTile, SectionShell, Tag, TechLine } from "./section-shell";

function typeLabel(t: string): string {
  const words = t.replace(/[-_]/g, " ");
  return t === "full_time" || t === "part_time"
    ? words.replace(" ", "-").replace(/^\w/, (c) => c.toUpperCase())
    : words.replace(/^\w/, (c) => c.toUpperCase());
}

/**
 * Studies and jobs as bars on one true time axis. Lengths and gaps are to
 * scale, which is the thing a list of date ranges cannot show.
 */
function CareerChart({
  experiences,
  education,
  generatedAt,
}: {
  experiences: PublicExperience[];
  education: PublicEducation[];
  generatedAt: string;
}) {
  const { spans, ticks } = careerSpans(experiences, education, generatedAt);
  if (spans.length < 2) return null;

  return (
    <figure className="reveal print:break-inside-avoid">
      <div className="relative">
        {/* Year rules run the full height, behind the bars. */}
        <div aria-hidden className="absolute inset-0">
          {ticks.map((tick) => (
            <span
              key={tick.label}
              className={cn("absolute inset-y-0 w-px bg-border", tick.minor && "hidden sm:block")}
              style={{ left: `${tick.at}%` }}
            />
          ))}
        </div>

        <ol className="relative space-y-4 pt-2 pb-6">
          {spans.map((span, i) => {
            // A late start would push its label off the right edge, so those
            // are set from the end of the bar instead.
            const fromEnd = span.start > 55;
            const style = { "--start": span.start, "--end": span.end, "--i": i } as CSSProperties;
            const bar = cn(
              "career-bar",
              span.kind === "job" ? "rounded-full bg-phase-second" : "rounded-[3px] bg-muted-foreground",
              span.current && "rounded-r-none",
            );
            return (
              <li key={span.id} className="relative h-13" style={style}>
                <p
                  className="absolute top-0 truncate text-[0.9375rem]/6"
                  style={
                    fromEnd
                      ? { right: `${100 - span.end}%`, maxWidth: `${span.end}%` }
                      : { left: `${span.start}%`, maxWidth: `${100 - span.start}%` }
                  }
                >
                  <span className="bg-phase-bg font-bold in-[.career-band]:bg-card">{span.place}</span>
                  <span className="hidden bg-phase-bg text-muted-foreground in-[.career-band]:bg-card sm:inline">
                    {" "}
                    {span.title}
                  </span>
                  <span className="sr-only">, {span.range}</span>
                </p>
                <span aria-hidden className={bar} />
              </li>
            );
          })}
        </ol>
      </div>

      <div aria-hidden className="relative h-6 border-t-2 border-foreground text-sm font-semibold">
        {ticks.map((tick) => (
          <span
            key={tick.label}
            className={cn("absolute top-1.5 -translate-x-1/2 first:translate-x-0", tick.minor && "hidden sm:block")}
            style={{ left: `${tick.at}%` }}
          >
            {tick.label}
          </span>
        ))}
        <span className="absolute top-1.5 right-0">Now</span>
      </div>
    </figure>
  );
}

export function ExperienceSection({
  experiences,
  education,
  generatedAt,
}: {
  experiences: PublicExperience[];
  education: PublicEducation[];
  generatedAt: string;
}) {
  if (experiences.length === 0) return null;
  const years = yearsOfExperience(experiences, generatedAt);

  return (
    <SectionShell
      id="experience"
      title={years >= 2 ? `${years} years of building` : "Career"}
      className="career-band bg-card"
    >
      <CareerChart experiences={experiences} education={education} generatedAt={generatedAt} />

      <ol className="mt-16 sm:mt-20">
        {experiences.map((e) => {
          const duration = durationLabel(e.startDate, e.endDate, generatedAt);
          const url = e.companyUrl ? safeHref(e.companyUrl) : null;
          const place = e.isRemote ? "Remote" : e.location;
          return (
            <li
              key={e.id}
              id={`job-${e.id}`}
              className="grid gap-x-10 gap-y-4 border-t py-9 first:border-t-0 first:pt-0 md:grid-cols-12"
            >
              <div className="md:col-span-4 lg:col-span-3">
                <p className="font-bold">
                  <time dateTime={e.startDate}>{formatRange(e.startDate, e.endDate)}</time>
                </p>
                {duration ? <p className="mt-0.5 text-muted-foreground">{duration}</p> : null}
                {e.endDate === null ? (
                  <div className="mt-2.5">
                    <Tag kind="job">Current</Tag>
                  </div>
                ) : null}
              </div>

              <div className="min-w-0 md:col-span-8 lg:col-span-9">
                <div className="flex items-start gap-4">
                  {e.logoUrl ? (
                    <LogoTile className="size-12">
                      <Image
                        src={e.logoUrl}
                        alt=""
                        width={48}
                        height={48}
                        sizes="48px"
                        unoptimized
                        className="size-full object-contain"
                      />
                    </LogoTile>
                  ) : null}
                  <div className="min-w-0">
                    <h3 className="wide text-[clamp(1.375rem,2.2vw,1.875rem)] leading-tight">{e.role}</h3>
                    <p className="mt-1.5 text-[1.0625rem]">
                      {url ? (
                        <a href={url} target="_blank" rel="noopener noreferrer" className="text-link">
                          {e.company}
                          <ArrowUpRightIcon className="ml-0.5 inline size-4" aria-hidden />
                          <ExternalLinkHint />
                        </a>
                      ) : (
                        <span className="font-semibold">{e.company}</span>
                      )}
                      <span className="text-muted-foreground">
                        , {typeLabel(e.employmentType).toLowerCase()}
                        {place ? `, ${place}` : ""}
                      </span>
                    </p>
                  </div>
                </div>

                {e.description ? (
                  <Markdown className="mt-4 max-w-[66ch] text-[1.0625rem] text-foreground">{e.description}</Markdown>
                ) : null}
                {e.highlights.length > 0 ? (
                  <ul className="mt-4 max-w-[66ch] list-disc space-y-1.5 pl-5 text-[1.0625rem]/7 marker:text-phase-second">
                    {e.highlights.map((h) => (
                      <li key={h} className="pl-1 break-words">
                        {h}
                      </li>
                    ))}
                  </ul>
                ) : null}
                <TechLine names={techNames(e.techStack, e.skills)} className="mt-4" />
              </div>
            </li>
          );
        })}
      </ol>
    </SectionShell>
  );
}
