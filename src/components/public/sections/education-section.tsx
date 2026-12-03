import Image from "next/image";
import type { PublicEducation } from "@/db/public-types";
import { formatRange } from "@/lib/format";
import { Markdown } from "@/components/public/markdown";
import { Monogram, SectionShell } from "./section-shell";

export function EducationSection({ education }: { education: PublicEducation[] }) {
  if (education.length === 0) return null;
  return (
    <SectionShell id="education" eyebrow="Learning" title="Education">
      <ul className="grid gap-4 sm:grid-cols-2">
        {education.map((e) => (
          <li key={e.id} className="rounded-2xl border bg-card p-5 shadow-xs">
            <div className="flex items-start gap-4">
              {e.logoUrl ? (
                <Image
                  src={e.logoUrl}
                  alt=""
                  width={44}
                  height={44}
                  sizes="44px"
                  unoptimized
                  className="size-11 shrink-0 rounded-xl border bg-background object-contain p-1"
                />
              ) : (
                <Monogram name={e.institution} className="size-11 text-sm" />
              )}
              <div className="min-w-0">
                <h3 className="font-semibold tracking-tight break-words">{e.institution}</h3>
                <p className="text-sm text-muted-foreground break-words">
                  {e.degree}
                  {e.fieldOfStudy ? `, ${e.fieldOfStudy}` : ""}
                </p>
              </div>
            </div>
            <p className="mt-3 flex flex-wrap gap-x-2 text-sm text-muted-foreground">
              <time dateTime={e.startDate}>{formatRange(e.startDate, e.endDate)}</time>
              {e.location ? <span>· {e.location}</span> : null}
              {e.grade ? <span>· {e.grade}</span> : null}
            </p>
            {e.description ? <Markdown className="mt-3 text-sm">{e.description}</Markdown> : null}
          </li>
        ))}
      </ul>
    </SectionShell>
  );
}
