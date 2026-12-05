/**
 * Renders a public section to a standalone HTML file, using the real
 * components and the real compiled CSS, with mock data and no database.
 *
 *   pnpm run build          # needed once, to produce the compiled CSS
 *   pnpm run ui:preview            # writes .next/ui-preview.html
 *   pnpm run ui:preview out.html --dark
 *
 * Then open it, or screenshot it headlessly:
 *   chrome --headless --screenshot=out.png --window-size=1280,2000 <file>
 *
 * This exists because the portfolio's content lives in Neon, so a design
 * change cannot be looked at whenever the database is unreachable - and a
 * layout you have not looked at is a layout you have not finished.
 */
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import type { PublicSkill, PublicSkillGroup } from "../src/db/public-types";
import type { SkillCategory } from "../src/db/schema";
import { SkillsSection } from "../src/components/public/sections/skills-section";

let seq = 0;
const s = (name: string, category: SkillCategory, level: number): PublicSkill => ({
  id: `s${++seq}`,
  name,
  category,
  level,
  iconUrl: null,
});

const GROUPS: PublicSkillGroup[] = [
  {
    category: "language",
    label: "Languages",
    skills: [s("TypeScript", "language", 5), s("Python", "language", 4), s("SQL", "language", 4), s("Go", "language", 2), s("Rust", "language", 1)],
  },
  {
    category: "frontend",
    label: "Frontend",
    skills: [s("React", "frontend", 5), s("Next.js", "frontend", 5), s("Tailwind CSS", "frontend", 4), s("Three.js", "frontend", 3), s("Framer Motion", "frontend", 2), s("Zustand", "frontend", 3)],
  },
  {
    category: "backend",
    label: "Backend",
    skills: [s("Node.js", "backend", 5), s("tRPC", "backend", 3), s("FastAPI", "backend", 3), s("GraphQL", "backend", 2)],
  },
  {
    category: "database",
    label: "Databases",
    skills: [s("PostgreSQL", "database", 4), s("Drizzle ORM", "database", 4), s("Redis", "database", 3), s("Pinecone", "database", 2)],
  },
  {
    category: "cloud",
    label: "Cloud",
    skills: [s("Vercel", "cloud", 4), s("AWS", "cloud", 3), s("Cloudflare", "cloud", 2)],
  },
  {
    category: "devops",
    label: "DevOps",
    skills: [s("Docker", "devops", 3), s("GitHub Actions", "devops", 3), s("Terraform", "devops", 1)],
  },
  {
    category: "tools",
    label: "Tools",
    skills: [s("Git", "tools", 4), s("Figma", "tools", 2), s("Playwright", "tools", 2)],
  },
];

function compiledCss(): string {
  const dir = join(process.cwd(), ".next/static/chunks");
  const files = readdirSync(dir).filter((f) => f.endsWith(".css"));
  if (files.length === 0) throw new Error("No compiled CSS found - run `pnpm run build` first.");
  return files.map((f) => readFileSync(join(dir, f), "utf8")).join("\n");
}

function page(body: string, css: string, dark: boolean): string {
  // next/font is not running here, so the font tokens are pointed at the
  // same families over the CDN. Everything else is the real stylesheet.
  return `<!doctype html>
<html lang="en" data-phase="afternoon" class="theme-ready${dark ? " dark" : ""}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>UI preview</title>
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Geist:wght@100..900&family=Geist+Mono:wght@100..900&family=Newsreader:opsz,wght@6..72,200..800&display=swap">
<style>
:root {
  --font-geist-sans: "Geist";
  --font-geist-mono: "Geist Mono";
  --font-newsreader: "Newsreader";
}
</style>
<style>${css}</style>
</head>
<body class="min-h-full flex flex-col bg-phase-bg">${body}</body>
</html>`;
}

const out = process.argv[2] ?? ".next/ui-preview.html";
const dark = process.argv.includes("--dark");
const html = page(renderToStaticMarkup(<SkillsSection groups={GROUPS} />), compiledCss(), dark);
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, html, "utf8");
console.log(`wrote ${html.length} bytes to ${out}`);
