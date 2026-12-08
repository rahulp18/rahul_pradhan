import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { techNames } from "@/db/dto";
import { getPublicPortfolio } from "@/db/queries";
import type { PublicPortfolio } from "@/db/public-types";
import { durationLabel, formatMonth, formatRange } from "@/lib/format";
import { markdownToPlain, truncate } from "@/lib/json-ld";
import { MAX_CONTEXT_CHARS } from "./config";

/**
 * A compact, plain-text digest of the whole portfolio for the system prompt.
 *
 * Cached on the same terms as the public page - `cacheTag("portfolio")` - so an
 * admin edit expires it through the existing contract in `src/server/cache.ts`
 * and no separate invalidation path exists to forget about.
 *
 * It must never read headers, cookies or the session: that would poison the
 * cache scope and, under `cacheComponents`, fail the build.
 *
 * The digest answers "what exists and what is it called". Detail comes from
 * tools, which return render-ready data. So every field here is either needed
 * to *answer* a short question or to let the model pick the right tool
 * argument (hence project slugs and skill category labels).
 */

const BIO_CHARS = 700;
const SUMMARY_CHARS = 180;
const DESCRIPTION_CHARS = 220;
const MAX_HIGHLIGHTS = 4;

function section(title: string, lines: string[]): string | null {
  const body = lines.filter(Boolean).join("\n");
  return body ? `## ${title}\n${body}` : null;
}

function list(values: string[]): string {
  return values.filter(Boolean).join(", ");
}

function profileLines(p: PublicPortfolio["profile"]): string[] {
  if (!p) return [];
  const socials = Object.entries(p.socials)
    .filter(([, url]) => Boolean(url))
    .map(([key, url]) => `${key}: ${url}`);
  return [
    `Name: ${p.fullName}`,
    `Headline: ${p.headline}`,
    p.location ? `Location: ${p.location}` : "",
    `Email: ${p.email}`,
    p.resumeUrl ? `Resume: available` : "",
    socials.length ? `Links: ${list(socials)}` : "",
    `Open to work: ${p.availableForWork ? "yes" : "no"}`,
    p.bio ? `Bio: ${truncate(markdownToPlain(p.bio), BIO_CHARS)}` : "",
  ];
}

function experienceLines(portfolio: PublicPortfolio): string[] {
  return portfolio.experiences.map((e) => {
    const where = [e.location, e.isRemote ? "remote" : ""].filter(Boolean).join(", ");
    const span = formatRange(e.startDate, e.endDate);
    const howLong = durationLabel(e.startDate, e.endDate, portfolio.generatedAt);
    const head = `- ${e.role} at ${e.company} (${e.employmentType.replace("_", " ")})${where ? ` - ${where}` : ""} | ${span}${howLong ? ` (${howLong})` : ""}`;
    const tech = techNames(e.techStack, e.skills);
    const detail = [
      tech.length ? `  Tech: ${list(tech)}` : "",
      ...e.highlights.slice(0, MAX_HIGHLIGHTS).map((h) => `  * ${truncate(h, DESCRIPTION_CHARS)}`),
    ].filter(Boolean);
    return [head, ...detail].join("\n");
  });
}

function projectLines(portfolio: PublicPortfolio): string[] {
  return portfolio.projects.map((p) => {
    const tech = techNames(p.techStack, p.skills);
    const links = [p.repoUrl ? "repo" : "", p.liveUrl ? "live demo" : ""].filter(Boolean);
    const head = `- "${p.title}" (slug: ${p.slug})${p.featured ? " [featured]" : ""}: ${truncate(p.summary, SUMMARY_CHARS)}`;
    const detail = [
      tech.length ? `  Tech: ${list(tech)}` : "",
      links.length ? `  Has: ${list(links)}` : "",
    ].filter(Boolean);
    return [head, ...detail].join("\n");
  });
}

function skillLines(portfolio: PublicPortfolio): string[] {
  return portfolio.skillsByCategory
    .filter((g) => g.skills.length)
    .map((g) => `- ${g.label}: ${list(g.skills.map((s) => `${s.name} (${s.level}/5)`))}`);
}

function educationLines(portfolio: PublicPortfolio): string[] {
  return portfolio.education.map((e) => {
    const field = e.fieldOfStudy ? `, ${e.fieldOfStudy}` : "";
    const grade = e.grade ? ` | ${e.grade}` : "";
    return `- ${e.degree}${field} - ${e.institution} | ${formatRange(e.startDate, e.endDate)}${grade}`;
  });
}

function credentialLines(portfolio: PublicPortfolio): string[] {
  return [
    ...portfolio.certifications.map(
      (c) => `- Certification: ${c.name} - ${c.issuer}${c.issueDate ? ` (${formatMonth(c.issueDate)})` : ""}`,
    ),
    ...portfolio.achievements.map(
      (a) => `- Achievement: ${a.title}${a.date ? ` (${formatMonth(a.date)})` : ""}`,
    ),
  ];
}

export type AssistantContext = {
  /** The digest, always within MAX_CONTEXT_CHARS. */
  text: string;
  /** Null when the owner has not filled in a profile yet. */
  ownerName: string | null;
  /** True when there is enough content to answer anything at all. */
  hasContent: boolean;
};

export async function getAssistantContext(): Promise<AssistantContext> {
  "use cache";
  cacheLife("max");
  cacheTag("portfolio");

  const portfolio = await getPublicPortfolio();
  const { profile } = portfolio;

  const sections = [
    section("Profile", profileLines(profile)),
    section(`Experience (${portfolio.experiences.length})`, experienceLines(portfolio)),
    section(`Projects (${portfolio.projects.length})`, projectLines(portfolio)),
    section("Skills", skillLines(portfolio)),
    section("Education", educationLines(portfolio)),
    section("Certifications and achievements", credentialLines(portfolio)),
  ].filter((s): s is string => s !== null);

  const full = sections.join("\n\n");
  // A hard stop rather than a target: the digest grows with the owner's content
  // and nothing else bounds it, so a prolific year must not silently double the
  // cost of every message. Tools can still reach anything that gets cut.
  const text =
    full.length > MAX_CONTEXT_CHARS
      ? `${full.slice(0, MAX_CONTEXT_CHARS)}\n\n[Digest truncated. Use the tools to look up anything not listed above.]`
      : full;

  return {
    text,
    ownerName: profile?.fullName ?? null,
    hasContent: Boolean(profile),
  };
}
