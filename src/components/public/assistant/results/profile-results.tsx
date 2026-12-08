import Image from "next/image";
import {
  AwardIcon,
  BadgeCheckIcon,
  GraduationCapIcon,
  MapPinIcon,
} from "lucide-react";
import type {
  AssistantEducationList,
  AssistantExperienceList,
  AssistantSkillList,
} from "@/lib/assistant-results";
import { safeHref } from "@/lib/safe-href";
import {
  AccentBadge,
  CornerTicks,
  ExternalLinkHint,
  LogoTile,
  Monogram,
} from "@/components/public/sections/section-shell";
import { TechTags } from "./project-results";
import { EmptyResult, LevelMeter, ResultFrame } from "./result-frame";

/** Skills, work history and qualifications, drawn for a reading column. */

export function SkillsResult({ result }: { result: AssistantSkillList }) {
  if (result.total === 0) {
    return <EmptyResult>No skills are listed on the portfolio yet.</EmptyResult>;
  }
  return (
    <ResultFrame
      label="Skills"
      meta={`${result.total} tracked`}
      more="/classic#skills"
      moreLabel="The full skill matrix"
    >
      <div className="panel relative space-y-4 p-4">
        <CornerTicks className="[--tick-inset:0.5rem] [--tick-len:8px]" />
        {result.groups.map((group) => (
          <div key={group.category}>
            <p className="eyebrow text-muted-foreground/80">{group.label}</p>
            <ul className="mt-2 flex flex-wrap gap-1.5">
              {group.skills.map((skill) => (
                <li
                  key={skill.name}
                  className="inline-flex items-center gap-2 rounded-lg border border-phase-accent/25 bg-phase-accent-soft/50 px-2 py-1"
                >
                  {skill.iconUrl ? (
                    <Image
                      src={skill.iconUrl}
                      alt=""
                      width={12}
                      height={12}
                      sizes="12px"
                      unoptimized
                      className="size-3 shrink-0 object-contain"
                    />
                  ) : null}
                  <span className="mono-data text-[0.6875rem] text-phase-accent">{skill.name}</span>
                  <LevelMeter level={skill.level} label={skill.name} />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </ResultFrame>
  );
}

export function ExperienceResult({ result }: { result: AssistantExperienceList }) {
  if (result.experiences.length === 0) {
    return <EmptyResult>No work history is listed on the portfolio yet.</EmptyResult>;
  }
  return (
    <ResultFrame
      label="Experience"
      meta={`${result.experiences.length} ${result.experiences.length === 1 ? "role" : "roles"}`}
      more="/classic#experience"
      moreLabel="The full timeline"
    >
      <ol className="relative flex flex-col gap-2.5 pl-6">
        {/* The spine is what makes a stack of cards read as a career rather
            than as a list; it dissolves at both ends so it has no hard stop. */}
        <span aria-hidden className="spine left-[5px]" />
        {result.experiences.map((entry) => {
          const current = /present/i.test(entry.period);
          const url = entry.companyUrl ? safeHref(entry.companyUrl) : null;
          return (
            <li key={entry.id} className="relative">
              <span
                aria-hidden
                className="absolute top-5 left-[5px] size-2 -translate-x-1/2 rounded-full bg-phase-accent ring-4 ring-phase-bg"
              />
              <article className="panel lift relative flex gap-3 p-3.5 sm:p-4">
                <CornerTicks className="[--tick-inset:0.5rem] [--tick-len:8px]" />
                {entry.logoUrl ? (
                  <LogoTile className="size-9">
                    <Image
                      src={entry.logoUrl}
                      alt=""
                      width={28}
                      height={28}
                      sizes="28px"
                      unoptimized
                      className="size-7 object-contain"
                    />
                  </LogoTile>
                ) : (
                  <Monogram name={entry.company} className="size-9 text-[0.6875rem]" />
                )}

                <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                    <h4 className="text-sm font-semibold tracking-tight sm:text-base">
                      {entry.role}
                    </h4>
                    <span aria-hidden className="text-muted-foreground/50">
                      /
                    </span>
                    {url ? (
                      <a
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm font-medium text-phase-accent underline decoration-phase-accent/30 underline-offset-4 transition-colors hover:decoration-phase-accent focus-visible:rounded-sm focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                      >
                        {entry.company}
                        <ExternalLinkHint />
                      </a>
                    ) : (
                      <span className="text-sm font-medium text-phase-accent">{entry.company}</span>
                    )}
                    {current ? <AccentBadge>Current</AccentBadge> : null}
                  </div>

                  <p className="mono-data flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.625rem] tracking-wide text-muted-foreground/80 uppercase">
                    <span>{entry.period}</span>
                    <span aria-hidden>&middot;</span>
                    <span>{entry.duration}</span>
                    <span aria-hidden>&middot;</span>
                    <span>{entry.employmentType}</span>
                    {entry.isRemote || entry.location ? (
                      <>
                        <span aria-hidden>&middot;</span>
                        <span className="inline-flex items-center gap-1">
                          <MapPinIcon className="size-2.5" aria-hidden />
                          {entry.isRemote ? "Remote" : entry.location}
                        </span>
                      </>
                    ) : null}
                  </p>

                  {entry.highlights.length > 0 ? (
                    <ul className="mt-0.5 space-y-1 text-[0.8125rem]/6 text-muted-foreground marker:text-phase-accent">
                      {entry.highlights.slice(0, 3).map((highlight) => (
                        <li key={highlight} className="ml-4 list-disc break-words pl-0.5">
                          {highlight}
                        </li>
                      ))}
                    </ul>
                  ) : null}

                  <TechTags tech={entry.tech} max={6} />
                </div>
              </article>
            </li>
          );
        })}
      </ol>
    </ResultFrame>
  );
}

export function EducationResult({ result }: { result: AssistantEducationList }) {
  const { education, credentials } = result;
  if (education.length === 0 && credentials.length === 0) {
    return <EmptyResult>No education or credentials are listed on the portfolio yet.</EmptyResult>;
  }

  return (
    <ResultFrame
      label="Qualifications"
      meta={`${education.length + credentials.length} entries`}
      more="/classic#education"
      moreLabel="Education and credentials"
    >
      <div className="flex flex-col gap-2.5">
        {education.map((entry) => (
          <article key={entry.id} className="panel lift relative flex gap-3 p-3.5">
            <CornerTicks className="[--tick-inset:0.5rem] [--tick-len:8px]" />
            {entry.logoUrl ? (
              <LogoTile className="size-9">
                <Image
                  src={entry.logoUrl}
                  alt=""
                  width={28}
                  height={28}
                  sizes="28px"
                  unoptimized
                  className="size-7 object-contain"
                />
              </LogoTile>
            ) : (
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-phase-accent-soft/70 text-phase-accent ring-1 ring-border/80 ring-inset">
                <GraduationCapIcon className="size-4" aria-hidden />
              </span>
            )}
            <div className="min-w-0 flex-1">
              <h4 className="text-sm font-semibold tracking-tight">{entry.degree}</h4>
              <p className="text-[0.8125rem] text-muted-foreground">
                {entry.institution}
                {entry.fieldOfStudy ? ` - ${entry.fieldOfStudy}` : ""}
              </p>
              <p className="mono-data mt-1 flex flex-wrap items-center gap-x-2 text-[0.625rem] tracking-wide text-muted-foreground/80 uppercase">
                <span>{entry.period}</span>
                {entry.grade ? (
                  <>
                    <span aria-hidden>&middot;</span>
                    <span>{entry.grade}</span>
                  </>
                ) : null}
                {entry.location ? (
                  <>
                    <span aria-hidden>&middot;</span>
                    <span>{entry.location}</span>
                  </>
                ) : null}
              </p>
            </div>
          </article>
        ))}

        {credentials.length > 0 ? (
          <ul className="grid gap-2.5 sm:grid-cols-2">
            {credentials.map((credential) => {
              const url = credential.url ? safeHref(credential.url) : null;
              const Icon = credential.kind === "certification" ? BadgeCheckIcon : AwardIcon;
              return (
                <li key={credential.id} className="panel lift relative flex gap-2.5 p-3">
                  <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-phase-accent-soft/70 text-phase-accent ring-1 ring-border/80 ring-inset">
                    <Icon className="size-3.5" aria-hidden />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h4 className="text-[0.8125rem] font-semibold tracking-tight">
                      {url ? (
                        <a
                          href={url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="outline-none after:absolute after:inset-0 after:content-[''] hover:text-phase-accent focus-visible:ring-3 focus-visible:ring-ring/50"
                        >
                          {credential.title}
                          <ExternalLinkHint />
                        </a>
                      ) : (
                        credential.title
                      )}
                    </h4>
                    <p className="mono-data mt-0.5 truncate text-[0.625rem] tracking-wide text-muted-foreground/80 uppercase">
                      {[credential.issuer, credential.date].filter(Boolean).join(" - ")}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : null}
      </div>
    </ResultFrame>
  );
}
