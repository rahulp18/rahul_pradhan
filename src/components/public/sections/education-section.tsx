import Image from "next/image";
import { GraduationCapIcon } from "lucide-react";
import type { PublicEducation } from "@/db/public-types";
import { formatRange } from "@/lib/format";
import { Markdown } from "@/components/public/markdown";
import { AccentBadge, LogoTile, Monogram, SectionShell } from "./section-shell";

export function EducationSection({ education }: { education: PublicEducation[] }) {
  if (education.length === 0) return null;
  return (
    <SectionShell
      id="education"
      index="04"
      eyebrow="Learning"
      title="Education"
      lead="Where the fundamentals came from."
      meta={`${education.length} ${education.length === 1 ? "institution" : "institutions"}`}
    >
      <ul className="stagger grid gap-5 sm:grid-cols-2">
        {education.map((e) => (
          <li key={e.id} className="panel lift sheen reveal-item relative overflow-hidden p-5 sm:p-6">
            <GraduationCapIcon
              aria-hidden
              className="pointer-events-none absolute -top-4 -right-4 size-28 text-phase-accent/[0.07]"
            />
            <div className="relative flex items-start gap-4">
              {e.logoUrl ? (
                <LogoTile className="size-12">
                  <Image
                    src={e.logoUrl}
                    alt=""
                    width={48}
                    height={48}
                    sizes="48px"
                    unoptimized
                    className="size-full rounded-lg object-contain"
                  />
                </LogoTile>
              ) : (
                <Monogram name={e.institution} className="size-12 text-sm" />
              )}
              <div className="min-w-0">
                <h3 className="font-semibold tracking-tight break-words">{e.institution}</h3>
                <p className="mt-1 text-sm break-words text-muted-foreground">
                  {e.degree}
                  {e.fieldOfStudy ? `, ${e.fieldOfStudy}` : ""}
                </p>
              </div>
            </div>

            <div className="relative mt-4 flex flex-wrap items-center gap-2 border-t border-border/70 pt-4">
              <time dateTime={e.startDate} className="eyebrow text-muted-foreground">
                {formatRange(e.startDate, e.endDate)}
              </time>
              {e.location ? <span className="text-xs text-muted-foreground">· {e.location}</span> : null}
              {e.grade ? <AccentBadge className="ml-auto">{e.grade}</AccentBadge> : null}
            </div>

            {e.description ? <Markdown className="relative mt-3 text-sm/6">{e.description}</Markdown> : null}
          </li>
        ))}
      </ul>
    </SectionShell>
  );
}
