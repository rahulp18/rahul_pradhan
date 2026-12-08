import type { PublicPortfolio, PublicProject } from "@/db/public-types";
import { techNames } from "@/db/dto";

type Json = string | number | boolean | null | Json[] | { [key: string]: Json };
type JsonObject = { [key: string]: Json };

/** Serializes for a `<script type="application/ld+json">` without allowing `</script>` breakouts. */
export function serializeJsonLd(data: unknown): string {
  const BS = String.fromCharCode(92);
  return JSON.stringify(data)
    .replace(/</g, `${BS}u003c`)
    .replace(new RegExp(String.fromCharCode(0x2028), "g"), `${BS}u2028`)
    .replace(new RegExp(String.fromCharCode(0x2029), "g"), `${BS}u2029`);
}

/** Drops null/undefined/""/empty arrays and objects, recursively. */
export function compact(value: Json | undefined): Json | undefined {
  if (value === undefined || value === null) return undefined;
  if (typeof value === "string") return value.trim() === "" ? undefined : value;
  if (Array.isArray(value)) {
    const items = value.map((v) => compact(v)).filter((v): v is Json => v !== undefined);
    return items.length ? items : undefined;
  }
  if (typeof value === "object") {
    const out: JsonObject = {};
    for (const [k, v] of Object.entries(value)) {
      const c = compact(v);
      if (c !== undefined) out[k] = c;
    }
    return Object.keys(out).length ? out : undefined;
  }
  return value;
}

export function markdownToPlain(md: string): string {
  return md
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/<[^>]*>/g, " ")
    .replace(/[`*_~>#]+/g, "")
    .replace(/^\s*[-+]\s+/gm, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function truncate(text: string, max: number): string {
  if (text.length <= max) return text;
  return `${text.slice(0, max).replace(/\s+\S*$/, "")}…`;
}

export function personJsonLd(portfolio: PublicPortfolio, siteUrl: string): JsonObject | null {
  const { profile, education, experiences, skillsByCategory } = portfolio;
  if (!profile) return null;
  const current = experiences.find((e) => e.endDate === null);
  const result = compact({
    "@context": "https://schema.org",
    "@type": "Person",
    name: profile.fullName,
    jobTitle: profile.headline,
    description: truncate(markdownToPlain(profile.bio), 300),
    url: siteUrl,
    image: profile.avatarUrl,
    email: profile.email ? `mailto:${profile.email}` : null,
    address: profile.location ? { "@type": "PostalAddress", addressLocality: profile.location } : null,
    sameAs: Object.values(profile.socials),
    alumniOf: education.map((e) => ({ "@type": "EducationalOrganization", name: e.institution })),
    worksFor: current ? { "@type": "Organization", name: current.company, url: current.companyUrl } : null,
    knowsAbout: skillsByCategory.flatMap((g) => g.skills.map((s) => s.name)),
  });
  return (result as JsonObject | undefined) ?? null;
}

export function projectJsonLd(
  project: PublicProject,
  authorName: string | null,
  siteUrl: string,
): JsonObject {
  const result = compact({
    "@context": "https://schema.org",
    "@type": project.repoUrl ? "SoftwareSourceCode" : "CreativeWork",
    name: project.title,
    description: project.summary,
    url: `${siteUrl}/projects/${project.slug}`,
    image: project.coverUrl,
    author: authorName ? { "@type": "Person", name: authorName } : null,
    codeRepository: project.repoUrl,
    keywords: techNames(project.techStack, project.skills),
    dateCreated: project.startDate,
  });
  return (result as JsonObject | undefined) ?? {};
}
