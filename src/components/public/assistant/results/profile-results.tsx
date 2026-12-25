import Image from "next/image";
import type {
  AssistantEducationList,
  AssistantExperienceList,
  AssistantSkill,
  AssistantSkillList,
} from "@/lib/assistant-results";
import { safeHref } from "@/lib/safe-href";
import { ExternalLinkHint, LogoTile, Tag, TechLine } from "@/components/public/sections/section-shell";
import { EmptyResult, ResultFrame } from "./result-frame";

/** Skills, work history and qualifications, drawn for a reading column. */

function Logo({ url }: { url: string | null }) {
  if (!url) return null;
  return (
    <LogoTile className="size-10">
      <Image src={url} alt="" width={32} height={32} sizes="32px" unoptimized className="size-full object-contain" />
    </LogoTile>
  );
}

/** Same rule as the portfolio: large for what the owner is hired for, small for the rest. */
function SkillNames({ skills, core }: { skills: AssistantSkill[]; core: boolean }) {
  if (skills.length === 0) return null;
  return (
    <ul
      aria-label={core ? "Strongest" : "Also works with"}
      className={core ? "wide flex flex-wrap gap-x-4 text-xl leading-snug" : "flex flex-wrap gap-x-4 text-[0.9375rem]/6"}
    >
      {skills.map((skill) => (
        <li key={skill.name}>{skill.name}</li>
      ))}
    </ul>
  );
}

export function SkillsResult({ result }: { result: AssistantSkillList }) {
  if (result.total === 0) {
    return <EmptyResult>No skills are listed on the portfolio yet.</EmptyResult>;
  }
  return (
    <ResultFrame label="Skills" more="/classic#skills" moreLabel="See skills on the portfolio">
      <div className="divide-y rounded-lg bg-card px-5">
        {result.groups.map((group) => (
          <div key={group.category} className="grid gap-x-5 gap-y-1 py-3.5 sm:grid-cols-[8rem_1fr] sm:items-baseline">
            <h3 className="text-[0.9375rem] font-semibold text-muted-foreground">{group.label}</h3>
            <div>
              <SkillNames skills={group.skills.filter((s) => s.level >= 4)} core />
              <SkillNames skills={group.skills.filter((s) => s.level < 4)} core={false} />
            </div>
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
    <ResultFrame label="Career" more="/classic#experience" moreLabel="See the full timeline">
      <ol className="divide-y rounded-lg bg-card px-5">
        {result.experiences.map((entry) => {
          const url = entry.companyUrl ? safeHref(entry.companyUrl) : null;
          const place = entry.isRemote ? "Remote" : entry.location;
          return (
            <li key={entry.id} className="flex gap-4 py-5">
              <Logo url={entry.logoUrl} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <h3 className="wide text-lg leading-tight">{entry.role}</h3>
                  {/present/i.test(entry.period) ? <Tag kind="job">Current</Tag> : null}
                </div>
                <p className="mt-1">
                  {url ? (
                    <a href={url} target="_blank" rel="noopener noreferrer" className="text-link">
                      {entry.company}
                      <ExternalLinkHint />
                    </a>
                  ) : (
                    <span className="font-semibold">{entry.company}</span>
                  )}
                  {place ? <span className="text-muted-foreground">, {place}</span> : null}
                </p>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  {entry.period}
                  {entry.duration ? ` (${entry.duration})` : ""}
                </p>
                {entry.highlights.length > 0 ? (
                  <ul className="mt-2.5 list-disc space-y-1 pl-5 text-[0.9375rem]/6 marker:text-phase-second">
                    {entry.highlights.slice(0, 3).map((highlight) => (
                      <li key={highlight} className="break-words">
                        {highlight}
                      </li>
                    ))}
                  </ul>
                ) : null}
                <TechLine names={entry.tech.slice(0, 6)} className="mt-2 text-sm" />
              </div>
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
    <ResultFrame label="Qualifications" more="/classic#education" moreLabel="See these on the portfolio">
      <ul className="divide-y rounded-lg bg-card px-5">
        {education.map((entry) => (
          <li key={entry.id} className="flex gap-4 py-4">
            <Logo url={entry.logoUrl} />
            <div className="min-w-0">
              <h3 className="leading-snug font-bold">
                {[entry.degree, entry.fieldOfStudy].filter(Boolean).join(", ")}
              </h3>
              <p className="mt-0.5 text-[0.9375rem]/6">
                {[entry.institution, entry.location].filter(Boolean).join(", ")}
              </p>
              <p className="text-sm/6 text-muted-foreground">
                {entry.period}
                {entry.grade ? `. Grade: ${entry.grade}` : ""}
              </p>
            </div>
          </li>
        ))}
        {credentials.map((credential) => {
          const url = credential.url ? safeHref(credential.url) : null;
          return (
            <li key={credential.id} className="py-4">
              <h3 className="leading-snug font-bold">
                {url ? (
                  <a href={url} target="_blank" rel="noopener noreferrer" className="text-link font-bold">
                    {credential.title}
                    <ExternalLinkHint />
                  </a>
                ) : (
                  credential.title
                )}
              </h3>
              <p className="mt-0.5 text-sm/6 text-muted-foreground">
                {[credential.issuer, credential.date].filter(Boolean).join(", ")}
              </p>
            </li>
          );
        })}
      </ul>
    </ResultFrame>
  );
}
