import Link from "next/link";
import type { AssistantContactCard, AssistantSearchResults } from "@/lib/assistant-results";
import { safeHref } from "@/lib/safe-href";
import { ExternalLinkHint } from "@/components/public/sections/section-shell";
import { EmptyResult, ResultFrame } from "./result-frame";

/** The contact card and the cross-section search results. */

const SECTION_LABELS: Record<AssistantSearchResults["hits"][number]["section"], string> = {
  about: "About",
  projects: "Work",
  experience: "Career",
  skills: "Skills",
  education: "Education",
  credentials: "Credentials",
};

export function ContactResult({ result }: { result: AssistantContactCard }) {
  const links = [
    ...(result.resumeUrl ? [{ label: "Resume (PDF)", url: result.resumeUrl }] : []),
    ...result.socials,
  ].flatMap((link) => {
    const href = safeHref(link.url);
    return href ? [{ label: link.label, href }] : [];
  });

  return (
    <section aria-label="Contact" className="rounded-lg bg-phase-accent p-5 text-phase-accent-foreground sm:p-6">
      <p>
        {result.name} is {result.availableForWork ? "available for work" : "not looking right now"}
        {result.location ? ` and based in ${result.location}` : ""}.
      </p>
      <a
        href={`mailto:${result.email}`}
        className="display mt-3 block w-fit max-w-full text-2xl break-all underline-offset-4 hover:underline focus-visible:outline-current! sm:text-3xl"
      >
        {result.email}
      </a>
      {links.length > 0 ? (
        <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-1">
          {links.map((link) => (
            <li key={link.label}>
              <a
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                className="text-link inline-flex min-h-9 items-center focus-visible:outline-current!"
              >
                {link.label}
                <ExternalLinkHint />
              </a>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}

export function SearchResult({ result }: { result: AssistantSearchResults }) {
  if (result.hits.length === 0) {
    return <EmptyResult>Nothing in the portfolio mentions &ldquo;{result.query}&rdquo;.</EmptyResult>;
  }
  return (
    <ResultFrame label="Found in the portfolio">
      <ul className="divide-y rounded-lg bg-card px-5">
        {result.hits.map((hit) => (
          <li key={`${hit.section}-${hit.href}-${hit.title}`} className="group relative py-3.5">
            <h3 className="font-bold">
              <Link
                href={hit.href}
                className="decoration-2 underline-offset-4 group-hover:underline after:absolute after:inset-0 after:content-['']"
              >
                {hit.title}
              </Link>
              <span className="ml-2 text-sm font-normal text-muted-foreground">{SECTION_LABELS[hit.section]}</span>
            </h3>
            <p className="mt-0.5 line-clamp-2 text-[0.9375rem]/6 break-words">{hit.snippet}</p>
          </li>
        ))}
      </ul>
    </ResultFrame>
  );
}
