import "server-only";
import { tool } from "ai";
import { z } from "zod";
import { techNames } from "@/db/dto";
import { getPublicPortfolio } from "@/db/queries";
import type { PublicExperience, PublicPortfolio, PublicProject } from "@/db/public-types";
import { durationLabel, formatMonth, formatRange } from "@/lib/format";
import { markdownToPlain, truncate } from "@/lib/json-ld";
import type {
  AssistantContactCard,
  AssistantCredential,
  AssistantEducationList,
  AssistantExperienceEntry,
  AssistantExperienceList,
  AssistantNotFound,
  AssistantProjectCard,
  AssistantProjectDetail,
  AssistantProjectList,
  AssistantSearchHit,
  AssistantSearchResults,
  AssistantSkillList,
} from "@/lib/assistant-results";

/**
 * The assistant's tools: read-only views over the cached portfolio.
 *
 * Two things make this set safe to expose on a public endpoint. There is no
 * write tool, so the worst a visitor can achieve is reading what the site
 * already publishes - which is why the route does not call `requireAdmin()`.
 * And every tool reads through `getPublicPortfolio()`, which is cached, so a
 * long tool-calling turn costs no extra database round trips.
 *
 * Each tool returns render-ready data for the UI and a short `toModelOutput`
 * summary for the model. Without that split the model would receive every
 * cover-image URL and gallery entry it is about to draw, pay for it in tokens,
 * and often re-type the data as a markdown list instead of letting the card do
 * the work.
 */

const DESCRIPTION_CHARS = 400;
const SNIPPET_CHARS = 160;
const DEFAULT_PROJECT_LIMIT = 6;
const MAX_SEARCH_HITS = 6;

function toProjectCard(p: PublicProject): AssistantProjectCard {
  return {
    slug: p.slug,
    title: p.title,
    summary: p.summary,
    coverUrl: p.coverUrl,
    tech: techNames(p.techStack, p.skills),
    repoUrl: p.repoUrl,
    liveUrl: p.liveUrl,
    featured: p.featured,
    period: p.startDate ? formatRange(p.startDate, p.endDate) : "",
  };
}

function toExperienceEntry(e: PublicExperience, reference: string): AssistantExperienceEntry {
  return {
    id: e.id,
    company: e.company,
    role: e.role,
    employmentType: e.employmentType.replace("_", " "),
    location: e.location,
    isRemote: e.isRemote,
    companyUrl: e.companyUrl,
    logoUrl: e.logoUrl,
    period: formatRange(e.startDate, e.endDate),
    duration: durationLabel(e.startDate, e.endDate, reference),
    highlights: e.highlights,
    tech: techNames(e.techStack, e.skills),
  };
}

function credentials(portfolio: PublicPortfolio): AssistantCredential[] {
  return [
    ...portfolio.certifications.map(
      (c): AssistantCredential => ({
        id: c.id,
        title: c.name,
        issuer: c.issuer,
        date: c.issueDate ? formatMonth(c.issueDate) : "",
        url: c.credentialUrl,
        kind: "certification",
      }),
    ),
    ...portfolio.achievements.map(
      (a): AssistantCredential => ({
        id: a.id,
        title: a.title,
        issuer: null,
        date: a.date ? formatMonth(a.date) : "",
        url: a.url,
        kind: "achievement",
      }),
    ),
  ];
}

/** Every tool returns this shape on a miss, so the model always gets a usable answer. */
function notFound(message: string): AssistantNotFound {
  return { notFound: true, message };
}

function text(value: string) {
  return { type: "text" as const, value };
}

const emptyInput = z.object({});

export const assistantTools = {
  showProjects: tool({
    description:
      "Show the owner's projects as cards. Use for any question about what they have built. " +
      "Pass `search` to narrow by title, summary or technology, or `featuredOnly` for highlights.",
    inputSchema: z.object({
      search: z.string().max(80).optional().describe("Free text, e.g. a technology or a domain"),
      featuredOnly: z.boolean().optional(),
      limit: z.number().int().min(1).max(12).optional(),
    }),
    async execute({ search, featuredOnly, limit }): Promise<AssistantProjectList> {
      const portfolio = await getPublicPortfolio();
      let projects = featuredOnly ? portfolio.featuredProjects : portfolio.projects;
      if (search) {
        const needle = search.toLowerCase();
        projects = projects.filter((p) =>
          [p.title, p.summary, ...techNames(p.techStack, p.skills)]
            .join(" ")
            .toLowerCase()
            .includes(needle),
        );
      }
      const total = projects.length;
      return {
        projects: projects.slice(0, limit ?? DEFAULT_PROJECT_LIMIT).map(toProjectCard),
        total,
      };
    },
    toModelOutput: ({ output }) =>
      text(
        output.projects.length
          ? `Showing ${output.projects.length} of ${output.total} project(s). The cards are already on screen; do not list them again. Titles and slugs: ${output.projects.map((p) => `${p.title} (${p.slug})`).join("; ")}.`
          : "No project matched. Say so and offer to show all projects instead.",
      ),
  }),

  showProject: tool({
    description:
      "Show one project in detail, by its slug. Get slugs from the portfolio summary or from showProjects.",
    inputSchema: z.object({ slug: z.string().min(1).max(120) }),
    async execute({ slug }): Promise<AssistantProjectDetail | AssistantNotFound> {
      const portfolio = await getPublicPortfolio();
      const project = portfolio.projects.find((p) => p.slug === slug);
      if (!project) {
        return notFound(
          `No project with slug "${slug}". Available slugs: ${portfolio.projects.map((p) => p.slug).join(", ") || "none"}.`,
        );
      }
      return {
        ...toProjectCard(project),
        description: project.description ? markdownToPlain(project.description) : null,
        gallery: project.gallery,
      };
    },
    toModelOutput: ({ output }) =>
      text(
        "notFound" in output
          ? output.message
          : `Showing "${output.title}" in a detail card. Summary: ${output.summary} Tech: ${output.tech.join(", ") || "not listed"}. ` +
            `${output.description ? truncate(output.description, DESCRIPTION_CHARS) : "No long description."} The card is on screen; add context rather than repeating it.`,
      ),
  }),

  showSkills: tool({
    description:
      "Show the owner's skills grouped by category, with the level they rated themselves. " +
      "Pass `category` to show only one group.",
    inputSchema: z.object({
      category: z
        .string()
        .max(40)
        .optional()
        .describe("Category name or label, e.g. backend, frontend, cloud"),
    }),
    async execute({ category }): Promise<AssistantSkillList> {
      const portfolio = await getPublicPortfolio();
      let groups = portfolio.skillsByCategory.filter((g) => g.skills.length);
      if (category) {
        const needle = category.toLowerCase();
        const matched = groups.filter(
          (g) => g.category.toLowerCase() === needle || g.label.toLowerCase().includes(needle),
        );
        if (matched.length) groups = matched;
      }
      return {
        groups: groups.map((g) => ({
          category: g.category,
          label: g.label,
          skills: g.skills.map((s) => ({ name: s.name, level: s.level, iconUrl: s.iconUrl })),
        })),
        total: groups.reduce((n, g) => n + g.skills.length, 0),
      };
    },
    toModelOutput: ({ output }) =>
      text(
        output.total
          ? `Showing ${output.total} skill(s) across ${output.groups.length} group(s): ${output.groups.map((g) => `${g.label} (${g.skills.map((s) => s.name).join(", ")})`).join(" | ")}. The badges are on screen; comment, do not re-list.`
          : "No skills are listed yet. Say so plainly.",
      ),
  }),

  showExperience: tool({
    description:
      "Show the owner's work history as a timeline. Use for questions about where they have worked, " +
      "for how long, or what they did in a role.",
    inputSchema: emptyInput,
    async execute(): Promise<AssistantExperienceList> {
      const portfolio = await getPublicPortfolio();
      return {
        experiences: portfolio.experiences.map((e) =>
          toExperienceEntry(e, portfolio.generatedAt),
        ),
      };
    },
    toModelOutput: ({ output }) =>
      text(
        output.experiences.length
          ? `Showing a timeline of ${output.experiences.length} role(s): ${output.experiences.map((e) => `${e.role} at ${e.company}, ${e.period}`).join("; ")}. The timeline is on screen.`
          : "No work history is listed yet. Say so plainly.",
      ),
  }),

  showEducation: tool({
    description:
      "Show education, certifications and achievements. Use for questions about degrees, courses, " +
      "qualifications or awards.",
    inputSchema: emptyInput,
    async execute(): Promise<AssistantEducationList> {
      const portfolio = await getPublicPortfolio();
      return {
        education: portfolio.education.map((e) => ({
          id: e.id,
          institution: e.institution,
          degree: e.degree,
          fieldOfStudy: e.fieldOfStudy,
          location: e.location,
          logoUrl: e.logoUrl,
          period: formatRange(e.startDate, e.endDate),
          grade: e.grade,
        })),
        credentials: credentials(portfolio),
      };
    },
    toModelOutput: ({ output }) =>
      text(
        output.education.length || output.credentials.length
          ? `Showing ${output.education.length} qualification(s) and ${output.credentials.length} credential(s): ${[...output.education.map((e) => `${e.degree} at ${e.institution}`), ...output.credentials.map((c) => c.title)].join("; ")}. The cards are on screen.`
          : "No education or credentials are listed yet. Say so plainly.",
      ),
  }),

  showContact: tool({
    description:
      "Show how to get in touch: email, social links, resume and whether the owner is open to work. " +
      "Use whenever someone asks to contact, hire, email or reach them.",
    inputSchema: emptyInput,
    async execute(): Promise<AssistantContactCard | AssistantNotFound> {
      const portfolio = await getPublicPortfolio();
      const p = portfolio.profile;
      if (!p) return notFound("No contact details are published yet.");
      return {
        name: p.fullName,
        email: p.email,
        location: p.location,
        resumeUrl: p.resumeUrl,
        socials: Object.entries(p.socials)
          .filter((entry): entry is [string, string] => Boolean(entry[1]))
          .map(([label, url]) => ({ label, url })),
        availableForWork: p.availableForWork,
      };
    },
    toModelOutput: ({ output }) =>
      text(
        "notFound" in output
          ? output.message
          : `Showing a contact card with the email, ${output.socials.length} link(s)${output.resumeUrl ? " and the resume" : ""}. Open to work: ${output.availableForWork ? "yes" : "no"}. Do not retype the email address; the card has it.`,
      ),
  }),

  searchPortfolio: tool({
    description:
      "Search across every section for a word or phrase. Use when a question does not map to one " +
      "section, e.g. 'has he used Kafka?' or 'anything about accessibility?'.",
    inputSchema: z.object({ query: z.string().min(2).max(80) }),
    async execute({ query }): Promise<AssistantSearchResults> {
      const portfolio = await getPublicPortfolio();
      const needle = query.toLowerCase();
      const hits: AssistantSearchHit[] = [];

      const push = (hit: AssistantSearchHit, haystack: string) => {
        if (haystack.toLowerCase().includes(needle)) hits.push(hit);
      };

      const p = portfolio.profile;
      if (p) {
        push(
          {
            section: "about",
            title: p.headline,
            snippet: truncate(markdownToPlain(p.bio), SNIPPET_CHARS),
            href: "/classic#about",
          },
          `${p.headline} ${p.bio}`,
        );
      }
      for (const project of portfolio.projects) {
        const tech = techNames(project.techStack, project.skills);
        push(
          {
            section: "projects",
            title: project.title,
            snippet: truncate(project.summary, SNIPPET_CHARS),
            href: `/projects/${project.slug}`,
          },
          [project.title, project.summary, project.description ?? "", ...tech].join(" "),
        );
      }
      for (const e of portfolio.experiences) {
        const tech = techNames(e.techStack, e.skills);
        push(
          {
            section: "experience",
            title: `${e.role} at ${e.company}`,
            snippet: truncate(e.highlights[0] ?? e.description ?? tech.join(", "), SNIPPET_CHARS),
            href: "/classic#experience",
          },
          [e.role, e.company, e.description ?? "", ...e.highlights, ...tech].join(" "),
        );
      }
      for (const group of portfolio.skillsByCategory) {
        for (const skill of group.skills) {
          push(
            {
              section: "skills",
              title: skill.name,
              snippet: `${group.label}, rated ${skill.level}/5`,
              href: "/classic#skills",
            },
            skill.name,
          );
        }
      }
      for (const e of portfolio.education) {
        push(
          {
            section: "education",
            title: `${e.degree} - ${e.institution}`,
            snippet: truncate(e.description ?? e.fieldOfStudy ?? "", SNIPPET_CHARS),
            href: "/classic#education",
          },
          [e.degree, e.institution, e.fieldOfStudy ?? "", e.description ?? ""].join(" "),
        );
      }
      for (const c of credentials(portfolio)) {
        push(
          {
            section: "credentials",
            title: c.title,
            snippet: [c.issuer, c.date].filter(Boolean).join(" - "),
            href: "/classic#credentials",
          },
          [c.title, c.issuer ?? ""].join(" "),
        );
      }

      return { query, hits: hits.slice(0, MAX_SEARCH_HITS) };
    },
    toModelOutput: ({ output }) =>
      text(
        output.hits.length
          ? `${output.hits.length} match(es) for "${output.query}": ${output.hits.map((h) => `[${h.section}] ${h.title} - ${h.snippet}`).join(" | ")}. Answer from these; the matches are also shown on screen.`
          : `Nothing in the portfolio matches "${output.query}". Say so honestly - do not guess - and suggest a related area that does exist.`,
      ),
  }),
} as const;

export type AssistantTools = typeof assistantTools;
