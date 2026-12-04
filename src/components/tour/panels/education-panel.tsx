import { AwardIcon, BadgeCheckIcon } from "lucide-react";
import type { PublicAchievement, PublicCertification, PublicEducation } from "@/db/public-types";
import { formatMonth, formatRange } from "@/lib/format";
import { safeHref } from "@/lib/safe-href";
import { ExternalLinkHint } from "@/components/public/sections/section-shell";
import { ClassicLink, PanelStack, SubHeading, panelLink } from "./panel-parts";

export function EducationPanel({
  education,
  certifications,
  achievements,
}: {
  education: PublicEducation[];
  certifications: PublicCertification[];
  achievements: PublicAchievement[];
}) {
  return (
    <PanelStack>
      <ul className="space-y-3">
        {education.map((e) => (
          <li key={e.id} className="rounded-2xl border bg-card p-4">
            <h3 className="font-semibold tracking-tight break-words">{e.institution}</h3>
            <p className="text-sm text-muted-foreground break-words">
              {e.degree}
              {e.fieldOfStudy ? `, ${e.fieldOfStudy}` : ""}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              <time dateTime={e.startDate}>{formatRange(e.startDate, e.endDate)}</time>
              {e.grade ? <span> · {e.grade}</span> : null}
            </p>
          </li>
        ))}
      </ul>
      {certifications.length > 0 ? (
        <div>
          <SubHeading>
            <span className="inline-flex items-center gap-2">
              <BadgeCheckIcon className="size-4 text-phase-accent" aria-hidden />
              Certifications
            </span>
          </SubHeading>
          <ul className="space-y-2 text-sm">
            {certifications.map((c) => (
              <li key={c.id}>
                <span className="font-medium break-words">{c.name}</span>
                <span className="text-muted-foreground">
                  {" · "}
                  {c.issuer}
                  {c.issueDate ? ` · ${formatMonth(c.issueDate)}` : ""}
                </span>
                {c.credentialUrl ? (
                  <a
                    href={safeHref(c.credentialUrl) ?? undefined}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`${panelLink} ml-2`}
                  >
                    View credential
                    <ExternalLinkHint />
                  </a>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {achievements.length > 0 ? (
        <div>
          <SubHeading>
            <span className="inline-flex items-center gap-2">
              <AwardIcon className="size-4 text-phase-accent" aria-hidden />
              Achievements
            </span>
          </SubHeading>
          <ul className="space-y-2 text-sm">
            {achievements.slice(0, 3).map((a) => (
              <li key={a.id}>
                <span className="font-medium break-words">{a.title}</span>
                {a.date ? <span className="text-muted-foreground"> · {formatMonth(a.date)}</span> : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      <ClassicLink section="education" />
    </PanelStack>
  );
}
