import type { PublicExperience } from "@/db/public-types";
import { durationLabel, formatRange } from "@/lib/format";
import { safeHref } from "@/lib/safe-href";
import { ChipList, ExternalLinkHint } from "@/components/public/sections/section-shell";
import { ClassicLink, PanelStack, panelLink } from "./panel-parts";

export function ExperiencePanel({
  experiences,
  generatedAt,
}: {
  experiences: PublicExperience[];
  generatedAt: string;
}) {
  return (
    <PanelStack>
      <ol className="relative space-y-7 border-l border-border pl-5">
        {experiences.map((e) => {
          const duration = durationLabel(e.startDate, e.endDate, generatedAt);
          return (
            <li key={e.id} className="relative">
              <span
                aria-hidden
                className="absolute -left-[calc(1.25rem+5px)] top-1.5 size-2.5 rounded-full bg-phase-accent ring-4 ring-background"
              />
              <h3 className="text-base font-semibold tracking-tight break-words">{e.role}</h3>
              <p className="text-sm text-muted-foreground">
                {e.companyUrl ? (
                  <a
                    href={safeHref(e.companyUrl) ?? undefined}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={panelLink}
                  >
                    {e.company}
                    <ExternalLinkHint />
                  </a>
                ) : (
                  <span className="font-medium text-foreground">{e.company}</span>
                )}
                {e.isRemote ? <span> · Remote</span> : e.location ? <span> · {e.location}</span> : null}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                <time dateTime={e.startDate}>{formatRange(e.startDate, e.endDate)}</time>
                {duration ? <span> · {duration}</span> : null}
              </p>
              {e.highlights.length > 0 ? (
                <ul className="mt-2 ml-4 list-disc space-y-1 text-sm text-muted-foreground marker:text-phase-accent">
                  {e.highlights.slice(0, 3).map((h) => (
                    <li key={h} className="pl-0.5 leading-6 break-words">
                      {h}
                    </li>
                  ))}
                </ul>
              ) : null}
              <div className="mt-3">
                <ChipList items={e.techStack} max={6} label={`Technologies used at ${e.company}`} />
              </div>
            </li>
          );
        })}
      </ol>
      <ClassicLink section="experience" />
    </PanelStack>
  );
}
