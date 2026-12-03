import { safeHref } from "@/lib/safe-href";
import { AwardIcon, BadgeCheckIcon } from "lucide-react";
import type { PublicAchievement, PublicCertification } from "@/db/public-types";
import { formatMonth } from "@/lib/format";
import { Markdown } from "@/components/public/markdown";
import { ExternalLinkHint, SectionShell } from "./section-shell";

const linkClass =
  "font-medium underline decoration-border underline-offset-4 hover:text-phase-accent hover:decoration-phase-accent focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none";

export function CredentialsSection({
  certifications,
  achievements,
}: {
  certifications: PublicCertification[];
  achievements: PublicAchievement[];
}) {
  if (certifications.length === 0 && achievements.length === 0) return null;
  return (
    <SectionShell id="credentials" eyebrow="Recognition" title="Certifications & achievements">
      <div className="grid gap-8 md:grid-cols-2">
        {certifications.length > 0 ? (
          <div>
            <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold tracking-tight">
              <BadgeCheckIcon className="size-4 text-phase-accent" aria-hidden />
              Certifications
            </h3>
            <ul className="space-y-3">
              {certifications.map((c) => (
                <li key={c.id} className="rounded-xl border bg-card p-4">
                  <p className="font-medium break-words">{c.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {c.issuer}
                    {c.issueDate ? ` · ${formatMonth(c.issueDate)}` : ""}
                    {c.expiryDate ? ` – expires ${formatMonth(c.expiryDate)}` : ""}
                  </p>
                  {c.credentialId ? (
                    <p className="mt-1 text-xs text-muted-foreground break-all">ID: {c.credentialId}</p>
                  ) : null}
                  {c.credentialUrl ? (
                    <a
                      href={safeHref(c.credentialUrl) ?? undefined}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`${linkClass} mt-2 inline-block text-sm`}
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
            <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold tracking-tight">
              <AwardIcon className="size-4 text-phase-accent" aria-hidden />
              Achievements
            </h3>
            <ul className="space-y-3">
              {achievements.map((a) => (
                <li key={a.id} className="rounded-xl border bg-card p-4">
                  <p className="font-medium break-words">{a.title}</p>
                  {a.date ? <p className="text-sm text-muted-foreground">{formatMonth(a.date)}</p> : null}
                  {a.description ? <Markdown className="mt-2 text-sm">{a.description}</Markdown> : null}
                  {a.url ? (
                    <a
                      href={safeHref(a.url) ?? undefined}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`${linkClass} mt-2 inline-block text-sm`}
                    >
                      Learn more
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
