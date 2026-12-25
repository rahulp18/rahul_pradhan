import type { ReactNode } from "react";
import Image from "next/image";
import { Markdown } from "@/components/public/markdown";
import type { PublicAchievement, PublicCertification, PublicEducation } from "@/db/public-types";
import { formatMonth, formatRange } from "@/lib/format";
import { safeHref } from "@/lib/safe-href";
import { ExternalLinkHint, LogoTile } from "./section-shell";

function Column({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-heading`} className="min-w-0">
      <h2 id={`${id}-heading`} className="wide text-2xl sm:text-3xl">
        {title}
      </h2>
      <ul className="mt-6 space-y-7 border-t-2 border-foreground pt-6">{children}</ul>
    </section>
  );
}

function Entry({
  title,
  lines,
  description,
  link,
  logoUrl,
}: {
  title: string;
  lines: (string | null)[];
  description?: string | null;
  link?: { url: string | null; label: string };
  logoUrl?: string | null;
}) {
  const href = link?.url ? safeHref(link.url) : null;
  return (
    <li className="flex gap-4">
      {logoUrl ? (
        <LogoTile className="size-11">
          <Image src={logoUrl} alt="" width={44} height={44} sizes="44px" unoptimized className="size-full object-contain" />
        </LogoTile>
      ) : null}
      <div className="min-w-0 break-words">
        <h3 className="text-lg leading-snug font-bold">{title}</h3>
        {lines.filter(Boolean).map((line) => (
          <p key={line} className="mt-1 text-[0.9375rem]/6 text-muted-foreground">
            {line}
          </p>
        ))}
        {description ? <Markdown className="mt-1.5 text-[0.9375rem] text-foreground">{description}</Markdown> : null}
        {href ? (
          <a href={href} target="_blank" rel="noopener noreferrer" className="text-link mt-1.5 inline-block text-[0.9375rem]">
            {link?.label}
            <span className="sr-only">: {title}</span>
            <ExternalLinkHint />
          </a>
        ) : null}
      </div>
    </li>
  );
}

/** Studies, certifications and awards: short, factual, side by side. */
export function QualificationsSection({
  education,
  certifications,
  achievements,
}: {
  education: PublicEducation[];
  certifications: PublicCertification[];
  achievements: PublicAchievement[];
}) {
  if (education.length + certifications.length + achievements.length === 0) return null;
  return (
    <div className="page-width grid gap-14 pb-20 sm:pb-28 md:grid-cols-[repeat(auto-fit,minmax(17rem,1fr))] md:gap-12 print:pb-6">
      {education.length > 0 ? (
        <Column id="education" title="Education">
          {education.map((e) => (
            <Entry
              key={e.id}
              title={e.institution}
              logoUrl={e.logoUrl}
              lines={[
                [e.degree, e.fieldOfStudy].filter(Boolean).join(", "),
                [formatRange(e.startDate, e.endDate), e.location].filter(Boolean).join(", "),
                e.grade ? `Grade: ${e.grade}` : null,
              ]}
              description={e.description}
            />
          ))}
        </Column>
      ) : null}

      {certifications.length > 0 ? (
        <Column id="credentials" title="Certifications">
          {certifications.map((c) => (
            <Entry
              key={c.id}
              title={c.name}
              lines={[
                [c.issuer, formatMonth(c.issueDate)].filter(Boolean).join(", "),
                c.expiryDate ? `Expires ${formatMonth(c.expiryDate)}` : null,
                c.credentialId ? `Credential ID ${c.credentialId}` : null,
              ]}
              link={{ url: c.credentialUrl, label: "View credential" }}
            />
          ))}
        </Column>
      ) : null}

      {achievements.length > 0 ? (
        <Column id={certifications.length > 0 ? "achievements" : "credentials"} title="Achievements">
          {achievements.map((a) => (
            <Entry
              key={a.id}
              title={a.title}
              lines={[formatMonth(a.date) || null]}
              description={a.description}
              link={{ url: a.url, label: "Learn more" }}
            />
          ))}
        </Column>
      ) : null}
    </div>
  );
}
