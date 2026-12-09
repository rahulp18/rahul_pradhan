import Link from "next/link";
import {
  ArrowUpRightIcon,
  FileTextIcon,
  MailIcon,
  MapPinIcon,
  SearchIcon,
} from "lucide-react";
import type { AssistantContactCard, AssistantSearchResults } from "@/lib/assistant-results";
import { safeHref } from "@/lib/safe-href";
import { CornerTicks, ExternalLinkHint } from "@/components/public/sections/section-shell";
import { EmptyResult, ResultFrame } from "./result-frame";

/** The contact card and the cross-section search results. */

const SECTION_LABELS: Record<AssistantSearchResults["hits"][number]["section"], string> = {
  about: "About",
  projects: "Projects",
  experience: "Experience",
  skills: "Skills",
  education: "Education",
  credentials: "Credentials",
};

export function ContactResult({ result }: { result: AssistantContactCard }) {
  const resume = result.resumeUrl ? safeHref(result.resumeUrl) : null;

  return (
    <ResultFrame label="Contact" more="/classic#contact" moreLabel="The contact section">
      <article className="panel relative overflow-hidden p-4 sm:p-5">
        <CornerTicks className="[--tick-inset:0.625rem] [--tick-len:10px]" />
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_80%_60%_at_80%_0%,var(--phase-glow),transparent_70%)] opacity-60"
        />

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <h4 className="display text-lg sm:text-xl">{result.name}</h4>
          <span className="mono-data inline-flex items-center gap-1.5 text-[0.625rem] tracking-wide text-phase-accent uppercase">
            <span className="status-dot" aria-hidden />
            {result.availableForWork ? "Available for work" : "Currently engaged"}
          </span>
        </div>

        {result.location ? (
          <p className="mono-data mt-1.5 inline-flex items-center gap-1.5 text-[0.625rem] tracking-wide text-muted-foreground/80 uppercase">
            <MapPinIcon className="size-2.5" aria-hidden />
            {result.location}
          </p>
        ) : null}

        <div className="mt-4 flex flex-wrap gap-2">
          <a
            href={`mailto:${result.email}`}
            className="inline-flex min-h-10 max-w-full items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition duration-300 hover:-translate-y-0.5 hover:bg-primary/90 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            <MailIcon className="size-4 shrink-0" aria-hidden />
            <span className="min-w-0 break-all">{result.email}</span>
          </a>
          {resume ? (
            <a
              href={resume}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-10 items-center gap-2 rounded-full border border-border/80 bg-card/70 px-4 text-sm font-medium transition duration-300 hover:-translate-y-0.5 hover:border-phase-accent/40 hover:text-phase-accent focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              <FileTextIcon className="size-4" aria-hidden />
              Resume
              <ExternalLinkHint />
            </a>
          ) : null}
        </div>

        {result.socials.length > 0 ? (
          <ul className="mt-3 flex flex-wrap gap-1.5">
            {result.socials.map((social) => {
              const href = safeHref(social.url);
              if (!href) return null;
              return (
                <li key={social.label}>
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mono-data inline-flex min-h-8 items-center gap-1 rounded-full border border-border/70 px-2.5 text-[0.625rem] tracking-wide text-muted-foreground uppercase transition-colors hover:border-phase-accent/40 hover:text-phase-accent focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                  >
                    {social.label}
                    <ArrowUpRightIcon className="size-2.5" aria-hidden />
                    <ExternalLinkHint />
                  </a>
                </li>
              );
            })}
          </ul>
        ) : null}
      </article>
    </ResultFrame>
  );
}

export function SearchResult({ result }: { result: AssistantSearchResults }) {
  if (result.hits.length === 0) {
    return (
      <EmptyResult>
        Nothing in the portfolio mentions &ldquo;{result.query}&rdquo;.
      </EmptyResult>
    );
  }

  return (
    <ResultFrame
      label="Found"
      meta={`${result.hits.length} ${result.hits.length === 1 ? "match" : "matches"}`}
    >
      <ul className="flex flex-col gap-2">
        {result.hits.map((hit) => (
          <li key={`${hit.section}-${hit.href}-${hit.title}`} className="panel lift relative p-3">
            <div className="flex items-start gap-2.5">
              <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-md bg-phase-accent-soft/70 text-phase-accent ring-1 ring-border/80 ring-inset">
                <SearchIcon className="size-3" aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline gap-2">
                  <h4 className="min-w-0 truncate text-[0.8125rem] font-semibold tracking-tight">
                    <Link
                      href={hit.href}
                      className="outline-none after:absolute after:inset-0 after:content-[''] focus-visible:ring-3 focus-visible:ring-ring/50"
                    >
                      {hit.title}
                    </Link>
                  </h4>
                  <span className="mono-data shrink-0 text-[0.625rem] tracking-wide text-muted-foreground/70 uppercase">
                    {SECTION_LABELS[hit.section]}
                  </span>
                </div>
                <p className="mt-0.5 line-clamp-2 text-[0.8125rem]/6 break-words text-muted-foreground">
                  {hit.snippet}
                </p>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </ResultFrame>
  );
}
