import type { ReactNode } from "react";
import { safeHref } from "@/lib/safe-href";
import { ArrowUpRightIcon, AwardIcon, BadgeCheckIcon } from "lucide-react";
import type { PublicAchievement, PublicCertification } from "@/db/public-types";
import { formatMonth } from "@/lib/format";
import { Markdown } from "@/components/public/markdown";
import { ExternalLinkHint, SectionShell } from "./section-shell";

const linkClass =
  "group/link relative z-10 mt-3 inline-flex items-center gap-1 text-sm font-medium text-phase-accent outline-none transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:rounded-sm";

function ColumnHeading({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <h3 className="mb-5 flex items-center gap-3 text-sm font-semibold tracking-tight">
      <span className="grid size-9 place-items-center rounded-xl bg-phase-accent-soft text-phase-accent ring-1 ring-phase-accent/15 ring-inset">
        {icon}
      </span>
      {children}
    </h3>
  );
}

export function CredentialsSection({
  certifications,
  achievements,
}: {
  certifications: PublicCertification[];
  achievements: PublicAchievement[];
}) {
  if (certifications.length === 0 && achievements.length === 0) return null;
  return (
    <SectionShell
      id="credentials"
      index="05"
      eyebrow="Recognition"
      title="Certifications & achievements"
      lead="Verified credentials and the moments worth marking."
      meta={`${certifications.length} certified · ${achievements.length} awarded`}
    >
      <div className="grid gap-10 md:grid-cols-2 md:gap-12">
        {certifications.length > 0 ? (
          <div>
            <ColumnHeading icon={<BadgeCheckIcon className="size-4.5" aria-hidden />}>Certifications</ColumnHeading>
            <ul className="stagger space-y-3">
              {certifications.map((c) => (
                <li key={c.id} className="panel lift reveal-item relative p-4 sm:p-5">
                  <p className="font-medium break-words">{c.name}</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    <span className="text-foreground/80">{c.issuer}</span>
                    {c.issueDate ? ` · ${formatMonth(c.issueDate)}` : ""}
                    {c.expiryDate ? ` – expires ${formatMonth(c.expiryDate)}` : ""}
                  </p>
                  {c.credentialId ? (
                    <p className="mono-data mt-2.5 inline-block rounded-md border border-border/60 bg-muted/60 px-2 py-1 text-[0.6875rem] break-all text-muted-foreground">
                      <span className="text-muted-foreground/60">ID</span> {c.credentialId}
                    </p>
                  ) : null}
                  {c.credentialUrl ? (
                    <a
                      href={safeHref(c.credentialUrl) ?? undefined}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={linkClass}
                    >
                      View credential
                      <ArrowUpRightIcon
                        className="size-3.5 transition-transform duration-300 group-hover/link:-translate-y-0.5 group-hover/link:translate-x-0.5"
                        aria-hidden
                      />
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
            <ColumnHeading icon={<AwardIcon className="size-4.5" aria-hidden />}>Achievements</ColumnHeading>
            <ul className="stagger space-y-3">
              {achievements.map((a) => (
                <li key={a.id} className="panel lift reveal-item relative p-4 sm:p-5">
                  <p className="font-medium break-words">{a.title}</p>
                  {a.date ? <p className="eyebrow mt-1.5 text-muted-foreground">{formatMonth(a.date)}</p> : null}
                  {a.description ? <Markdown className="mt-2 text-sm/6">{a.description}</Markdown> : null}
                  {a.url ? (
                    <a
                      href={safeHref(a.url) ?? undefined}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={linkClass}
                    >
                      Learn more
                      <ArrowUpRightIcon
                        className="size-3.5 transition-transform duration-300 group-hover/link:-translate-y-0.5 group-hover/link:translate-x-0.5"
                        aria-hidden
                      />
                      <ExternalLinkHint />
                    </a>
                  ) : null}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
    </SectionShell>
  );
}
