# Phase 7 Prompt: Classic 2D Portfolio (Skip Tour)

> Run with `/phase start 7` in Claude Code, or copy everything below the line into a new session (Sonnet 5.5).

---

You are a senior full-stack engineer working in `d:\learnings\rahul_pradhan` (Windows, Node 22, **pnpm 11**). This is **Phase 7 of 12** of a personal portfolio (roadmap: `prompt/phases.md`). Read `CLAUDE.md` first and follow its hard rules. Do **only** Phase 7: no 3D scene, no robot, no Zustand (Phase 8+).

## Goal of this phase
Build the **classic 2D portfolio**, the "Skip tour" view that also serves as the SEO and accessibility path. After this phase the site is **shippable** even with no 3D:
1. `/classic`: a single, server-rendered, minimal resume page with every section (About, Experience, Education, Projects, Skills, Certifications and Achievements, Contact).
2. `/projects/[slug]`: a project detail page, statically generated for every project.
3. SEO: per-page metadata, Open Graph images, `sitemap.xml`, `robots.txt`, JSON-LD (`Person` and `CreativeWork`/`SoftwareSourceCode`).
4. Responsive, accessible (WCAG AA), print-friendly, and fast.
5. It uses the Phase 6 theme (phase accent, light/dark, switcher), and reads **only** from the Phase 5 public data layer.

## Current state (verified)
- Next.js **16.5.0**, `cacheComponents: true`, `partialPrefetching: true`. App Router in `src/app`.
- **Phase 5 data layer** (`src/db/queries.ts`, `"use cache"` + `cacheTag("portfolio")`): `getPublicPortfolio()`, `getPublicProjectBySlug(slug)` (returns `null` if not found; never throws), `getPublicProjectSlugs()`. DTO types in `src/db/public-types.ts`: `PublicProfile`, `PublicExperience`, `PublicEducation`, `PublicProject` (with `gallery: {url, alt}[]`, `slug`, `coverUrl`, `techStack`, `repoUrl`, `liveUrl`, `featured`, dates as strings), `PublicSkill` (`level` number, `category`), `PublicCertification`, `PublicAchievement`, `PublicGuideScript`, and `PublicPortfolio` (including `skillsByCategory: {category, label, skills}[]`). Dates are strings (ISO or `YYYY-MM-DD`/`YYYY-MM`; check the schema and seed for the exact format before writing a formatter).
- **Phase 6 theme system** (`src/theme/*`, `src/components/theme/*`): `ThemeProvider` mounted in the root layout, `<ThemeSwitcher />`, `<Greeting />`, phase tokens (`bg-phase-accent`, `text-phase-accent`, `bg-phase-accent-soft`, `--phase-glow`) in `globals.css`. The admin scope ignores the accent. Read `src/theme/README.md`.
- `src/app/page.tsx` is the temporary landing (avatar, name, headline, socials, "Portfolio tour coming soon", `UpdatedAt` footer). `src/components/public/` has `social-links.tsx`, `updated-at.tsx`.
- `react-markdown` ^10 is installed (used by admin previews). **No sanitizer or remark/rehype plugins** are installed.
- `next.config.ts` allows `https://*.ufs.sh/f/**` for `next/image`.
- `src/lib/admin-options.ts` has `SKILL_CATEGORIES`. `src/lib/format.ts` has formatting helpers (check what exists before adding new ones).
- Env (`src/lib/env.ts`) has **no site URL**. Metadata and the sitemap need an absolute base URL.
- Owner standing requirement: **every new screen must look modern and polished**: refined typography, generous whitespace, subtle motion, great empty states.

---

## Step 0: Prerequisites (required)
1. Read `.claude/memory/index.md` and `working.md`. If **Phase 6 is not committed**, stop and ask the owner to confirm Phase 6's pending browser checks and commit (`feat: phase 6 time-based theme system`), then run `/consolidate end-of-phase 6`. Don't mix phases in one commit.
2. Read these local docs (`node_modules/next/dist/docs/app/`, or ask the `next-docs-expert` agent) and follow them over your memory:
   - `api-reference/functions/generate-metadata.md` (`generateMetadata`, `Metadata`, `metadataBase`, `alternates`, `openGraph`, `robots`) and how metadata interacts with `cacheComponents`/Suspense.
   - `api-reference/functions/generate-static-params.md` plus dynamic routes with `cacheComponents` (what happens to params not returned by `generateStaticParams`, `dynamicParams`, **async `params`**, and where `<Suspense>` is required).
   - `api-reference/file-conventions/metadata/opengraph-image.md`, `sitemap.md`, `robots.md`, and `api-reference/functions/image-response.md` (`ImageResponse` limits: supported CSS, fonts, size).
   - `api-reference/file-conventions/not-found.md` and `api-reference/functions/not-found.md`.
   - `api-reference/components/image.md` (`sizes`, `priority`/`preload`, `placeholder`, remote patterns).
   - `api-reference/file-conventions/loading.md` only if you add it.
3. Check how react-markdown 10 handles raw HTML by default (it does **not** render raw HTML unless `rehype-raw` is added). Confirm it, and don't add `rehype-raw`.

## Step 1: Shared pieces (before the pages)
### 1a. Site URL
- Add an **optional** `NEXT_PUBLIC_SITE_URL`-style value? **No**: keep it server-only. Add `SITE_URL` (optional, valid URL, no trailing slash) to `src/lib/env.ts` and `.env.example` (`SITE_URL="http://localhost:3000"` with a comment that production sets the real domain in Phase 12).
- Create `src/lib/site.ts` (`import "server-only"`) exporting `getSiteUrl()` that returns `SITE_URL` or falls back to `http://localhost:3000` in development. In production with no `SITE_URL`, fall back to `VERCEL_PROJECT_PRODUCTION_URL` (`https://` + value) if present, else `http://localhost:3000` and `console.warn` once. Do not throw at build (a missing value must not break `next build`).
- Set `metadataBase: new URL(getSiteUrl())` in the root layout's `metadata`. Keep everything else the Phase 6 layout has.

### 1b. Markdown renderer (`src/components/public/markdown.tsx`)
A small server-compatible component wrapping `react-markdown` for `bio`, `description` fields. Requirements:
- **Safe by default:** no raw HTML. Links open with `rel="noopener noreferrer"` (and `target="_blank"` for external only). Allow only `http`, `https`, `mailto` hrefs (react-markdown's `urlTransform`). Images are not allowed in markdown here (render nothing or the alt text).
- Typographic styling with Tailwind classes via the `components` prop (**no** `@tailwindcss/typography` unless already installed; ask the owner before adding it): paragraphs, lists, inline code, links (underline offset + phase-accent on hover), blockquote, headings downshifted (a `# ` in content renders as `h3`, so the page's heading hierarchy stays correct).

### 1c. Date helpers (`src/lib/format.ts`, extend, don't duplicate)
`formatMonthYear("2023-04")` → "Apr 2023"; `formatRange(start, end)` → "Apr 2023 – Present" / "Apr 2023 – Jun 2024"; `durationLabel(start, end)` → "1 yr 2 mos". Handle `null` end (Present). Pure functions, locale fixed to `en-US` (these render on the server inside a cached page, so they must not depend on the visitor's locale or `Date.now()` for anything but the "Present" duration, and **that must not be computed in a cached scope**: if you show a duration for current roles, compute it from `generatedAt`, not from `new Date()`). Verify the actual date strings in the schema/seed first.

### 1d. Section components (`src/components/public/sections/`)
One server component per section, each taking its slice of `PublicPortfolio` as props (so Phase 10's 3D panels can reuse their content shapes later). Each renders `<section id="…" aria-labelledby="…-heading">` with an `h2`:
`about-section`, `experience-section`, `education-section`, `projects-section`, `skills-section`, `credentials-section` (certifications + achievements), `contact-section`.
Design (modern, minimal, monochrome-first, phase accent second):
- **About:** avatar (`next/image`, `sizes`, initials fallback), name as the page `h1`, headline, location, "Available for work" badge, bio via the Markdown component, resume download button when `resumeUrl` exists.
- **Experience:** a vertical timeline. Company logo (or monogram), role, company (link if `companyUrl`), employment type + location + "Remote" chip, date range + duration, description (markdown), highlights as a list, tech stack as chips. Most recent first (the data layer's order; don't re-sort unless the data layer doesn't).
- **Education:** compact cards: institution, degree + field, dates, grade, description.
- **Projects:** responsive card grid (1/2/3 columns). Cover image with fixed aspect ratio (`aspect-video`, `object-cover`) or a tasteful gradient placeholder; title, summary, tech chips (cap at ~5 with "+N"), "Featured" marker. The **whole card links** to `/projects/[slug]` via a single stretched link (one focusable element per card; repo/live links as separate secondary buttons that sit above the stretched link).
- **Skills:** grouped by `skillsByCategory`, shown as chips with an optional subtle level indicator (decorative only: `aria-hidden` bars plus the level conveyed in text for assistive tech, e.g. `sr-only` "Proficiency 4 of 5").
- **Credentials:** certifications (issuer, date, credential link) and achievements (title, date, description, optional link).
- **Contact:** email (`mailto:`), socials (reuse `social-links.tsx`), location, availability. **No contact form** (out of scope; no new write path). Keep a calm, confident closing section.
- Every section **hides itself if its data is empty** (no empty headings). If the whole portfolio is empty, `/classic` shows one polished "Content coming soon" state.
- Reduce motion: subtle fade/slide-in on scroll only under `@media (prefers-reduced-motion: no-preference)` and implemented with CSS only (no animation library, no layout shift, content visible with JS off).

### 1e. Page chrome (`src/components/public/`)
- `site-header.tsx`: a sticky, translucent (backdrop-blur) header with the owner's name/monogram, in-page anchor nav (About, Experience, Education, Projects, Skills, Contact), the `<ThemeSwitcher />`, and a **"Take the 3D tour"** link. For now it points to `/` (Phase 10 builds the real tour). Use a readable `aria-label="Primary"` nav. On mobile, collapse to a **sheet/menu** (existing shadcn `sheet`) with large touch targets, keyboard accessible, focus trapped and restored.
- `site-footer.tsx`: copyright with the profile's name, back-to-top link, `UpdatedAt`.
- A **skip-to-content link** as the first focusable element (visible on focus).
- **Scroll-spy** highlight of the current section in the nav is optional polish. If you add it, use `IntersectionObserver` in a small client component, and keep the nav fully functional without it.
- Anchors: `scroll-margin-top` so the sticky header never covers headings; `html { scroll-behavior: smooth }` only under `prefers-reduced-motion: no-preference`.

## Step 2: `/classic` (`src/app/classic/page.tsx`)
- A **server component** that calls `getPublicPortfolio()` and composes the sections. Fully static/prerendered. No `cookies()`/`headers()`/time reads. No `"use cache"` in the page itself (the data layer already has it).
- `generateMetadata` (or a static `metadata` export if no data is needed): title `"<fullName> | <headline>"` (fall back to `"Portfolio"`), description from the headline plus first ~150 characters of the bio with markdown stripped, `alternates.canonical: "/classic"`, Open Graph (`type: "profile"`), Twitter `summary_large_image`. With `cacheComponents`, follow the docs for how data-dependent metadata is allowed.
- **JSON-LD `Person`** as `<script type="application/ld+json">` built from the DTO: `name`, `jobTitle` (headline), `description`, `url`, `image`, `email` (`mailto:`), `address` (location text only), `sameAs` (socials), `alumniOf` (education), `worksFor` (current role, `endDate == null`), `knowsAbout` (skill names). **Safely serialize**: `JSON.stringify(...).replace(/</g, "\\u003c")` to prevent `</script>` injection. Omit empty fields rather than emitting `null`/`""`. Put the helper in `src/lib/json-ld.ts` (pure, unit-testable).
- Exactly **one `h1`**, sequential heading levels, landmarks (`header`, `nav`, `main`, `footer`).
- Optional **print styles** (`@media print`): hide header/switcher/footer actions, black on white, show link URLs for external links. Keep it small.

## Step 3: `/projects/[slug]` (`src/app/projects/[slug]/page.tsx`)
- `generateStaticParams` from `getPublicProjectSlugs()`. If there are no projects, return `[]`; consult the docs for the `cacheComponents` rule about dynamic params (an empty or missing build-time sample can cause a build error). Resolve it per the docs, and record the outcome with `/remember`.
- `params` is **async** in this Next version. Await it.
- Unknown slug → `notFound()` (using `getPublicProjectBySlug` returning `null`). Add `src/app/not-found.tsx`, a polished global 404 consistent with the theme (links to `/classic` and `/`).
- Page content: back link ("← All projects" to `/classic#projects`), title (`h1`), summary, meta row (dates, "Featured"), cover image (priority/preload, `sizes`), live and repo buttons (external, `rel="noopener noreferrer"`), description (markdown), tech chips, **gallery** (responsive grid; each image has the stored `alt`; clicking opens a **Dialog lightbox** from existing shadcn `dialog` with keyboard navigation and Esc, as a small client component. Without JS the images still show), and **prev/next project** links derived from `getPublicPortfolio().projects` order.
- `generateMetadata` per project: title `"<title> | <fullName>"`, description = `summary`, canonical `/projects/<slug>`, Open Graph with the project's cover (or the generated OG image from Step 4).
- JSON-LD for the project: `CreativeWork` (or `SoftwareSourceCode` when `repoUrl` exists) with `name`, `description`, `url`, `image`, `author` (Person name), `codeRepository`, `keywords` (tech stack), `dateCreated`.

## Step 4: SEO files
- `src/app/sitemap.ts`: `/`, `/classic`, and every `/projects/<slug>` as absolute URLs using `getSiteUrl()`. `lastModified` from `generatedAt` (not `new Date()` at request time).
- `src/app/robots.ts`: allow `/`, **disallow `/admin` and `/api/`**, and point to the sitemap. (The admin must never be indexed.) Also ensure admin pages emit `robots: { index: false, follow: false }` metadata in the admin layout if it doesn't already. Add it if missing; this is the only admin change allowed in this phase.
- **OG image:** `src/app/classic/opengraph-image.tsx` and a project one at `src/app/projects/[slug]/opengraph-image.tsx` using `ImageResponse`, 1200×630, with name + headline (or the project title + summary + tech chips) on a clean monochrome card. Fonts: use what the docs allow without a network fetch at request time (a bundled font file or the default). If the cover image is a remote UploadThing URL, don't fetch it in the OG route unless the docs show it working in this setup. A text-only card is fine. Add alt text via the file's `alt` export.
- `/` keeps its Phase 5/6 content; add a link in the temporary landing to **"View classic portfolio →"** (`/classic`) so the page is reachable. Don't redesign `/`.
- Favicon: keep `src/app/favicon.ico`. Don't add icon sets.

## Step 5: Accessibility, performance, quality gates
- **Accessibility:** semantic landmarks; one `h1` per page; focus-visible styles using the existing ring token; all images have meaningful `alt` (decorative → `alt=""`); link text is descriptive (no bare "click here"); external links indicate "opens in new tab" for assistive tech (visually hidden text); color contrast ≥ AA in **all five phases** and both modes (reuse Phase 6's contrast approach to spot-check the new surfaces: muted text on cards, chips, timeline lines); touch targets ≥ 44px on mobile; everything usable by keyboard only; no content hidden behind hover.
- **Performance:** `next/image` everywhere with `sizes`; only the above-the-fold avatar/cover gets priority; no client JS except the mobile menu, scroll-spy (optional), lightbox, theme pieces. Verify with the build output and the browser Network tab that `/classic` ships minimal JS. No layout shift (reserve image space).
- **Responsive:** 320px, 375px, 768px, 1024px, 1440px, with no horizontal scroll at any width. Long words and URLs wrap (`break-words`/`min-w-0`).
- **Security:** no `dangerouslySetInnerHTML` except the JSON-LD script (sanitized as above). No upload keys or private fields (the DTO already guarantees this; verify in the page HTML).

## Constraints
- pnpm only. **No new dependencies** unless the docs require one (`@tailwindcss/typography`, `rehype-*`, animation libraries, etc. all need owner approval first).
- **No migrations**; don't change the schema, auth, uploads, the public data layer's API (`src/db/*`), admin forms, or the theme architecture. Adding fields to DTOs is out of scope. If something needed is missing from the DTOs, stop and ask.
- Public pages read data **only** through `getPublicPortfolio()` / `getPublicProjectBySlug()` / `getPublicProjectSlugs()`. Never import `@/db/index`, drizzle, or `src/server/*` into pages or components.
- Never read the clock, cookies, headers, or session in the server render of these pages. Don't add `"use cache"` to page or component files (it lives in the data layer).
- Client components are small and leaf-level; never import `@/auth`, `@/db`, or `src/server/*` in them.
- TypeScript strict, no `any`. Named exports (default only where Next requires it: `page`, `layout`, `not-found`, `opengraph-image`, `sitemap`, `robots`). Tailwind tokens only (no hard-coded colors in components; `ImageResponse` is the one allowed exception).
- Don't build the 3D scene, a contact form, a blog, search, or analytics. Don't start Phase 8.

## Definition of done: verify each item and report the results
1. `pnpm run typecheck`, `pnpm run lint`, `pnpm run build`: all pass. Report the build-output symbols for `/`, `/classic`, `/projects/[slug]` (and which slugs were prerendered), `/sitemap.xml`, `/robots.txt`. `pnpm run db:generate` reports no changes.
2. **Content:** `/classic` renders every populated section from the seeded data, and a section disappears when its data is empty (test by temporarily using an empty slice in a throwaway script or story, not by editing the DB; revert anything you touch).
3. **Project pages:** every seeded project loads at `/projects/<slug>`. An unknown slug returns **404** with the polished not-found page (`curl -I`).
4. **No private data:** the HTML of `/classic` and `/projects/<slug>` contains no `*_key` values, no `phone`, and no `createdAt`.
5. **SEO:** view source shows correct `<title>`, description, canonical, `og:*`, `twitter:*`, and valid JSON-LD. Parse the JSON-LD with `JSON.parse` in a script, and confirm no `</script>` injection by testing `json-ld.ts` with a hostile string (`"</script><script>alert(1)</script>"`). `sitemap.xml` lists all URLs absolutely. `robots.txt` disallows `/admin` and `/api/`. The OG image routes return a PNG (`curl -I`, 200, `image/png`).
6. **Markdown safety:** a bio or description containing `<script>`, `<img onerror>`, and a `javascript:` link renders as inert text, with no executable output (test with the component in a throwaway script).
7. **Theme integration:** `/classic` follows all five phases, light/dark, and the switcher. There's no flash and no hydration warnings. Contrast spot-check table for the new surfaces (≥ 4.5:1 for text).
8. **Accessibility:** one `h1`; heading order is sequential; skip link works; the mobile menu is keyboard-operable with focus trapped and restored; the lightbox traps focus and closes on Esc; all interactive elements have a visible focus state. Run an automated audit if one is available without new deps (e.g. Lighthouse in Chrome DevTools). Report the Accessibility and SEO scores (**target ≥ 95 each**) and Best Practices.
9. **Responsive:** no horizontal scroll from 320px to 1440px (report how you checked).
10. **Caching still works:** after editing a project in `/admin`, `/classic` and `/projects/<slug>` show the change on reload, with no restart (Phase 5's invalidation covers these pages through the data layer). A newly **created** project's page works the first time it's visited (not 404) and appears in the sitemap after the edit.
11. `/admin` and its forms are unchanged and still `noindex`. No client component imports `@/db/*`.

Items 7–10 need a browser and a running server. Run what you can (curl, scripts, build output). For the rest, give the owner exact steps, and say plainly what you verified and what still needs the owner.

## Finish
Run `/phase finish 7`. That runs **phase-verifier**, then **code-reviewer** (fix critical and important findings), then shows the results to the owner, then consolidates memory. Then commit `feat: phase 7 classic 2d portfolio and seo` (never `.env.local`). Don't start Phase 8. After this phase, tell the owner the site is shippable and that Phase 12 handles deployment.
