# CLAUDE.md

@AGENTS.md

## Project
A personal portfolio, served as a single 2D site at `/`: About, Experience, Education, Projects, Skills, Contact, plus `/projects/[slug]` detail pages. All content is resume data the single owner edits in a private admin dashboard. The site's theme follows the visitor's local time of day (five phases), with a manual override.

**The 3D robot tour was removed on 2026-12-08** at the owner's request, along with `src/three`, `src/store`, the tour panels, the `guide_script` table, and the three/R3F/drei/gsap/zustand dependencies. The old `/classic` URL permanently redirects to `/`.

**The visual redesign was built on 2026-12-25.** The owner chose "Map of my work" (the hero is a map of projects, jobs and skills placed by what they share; the chat page lights the same map) and "Five real colour worlds" (each time-of-day phase is a full palette). Layout: `src/lib/work-map.ts`. Palette rules: [src/theme/README.md](src/theme/README.md).

- **Roadmap:** [prompt/phases.md](prompt/phases.md), 12 phases built **one per session**.
- **Phase prompts:** `prompt/phase-N.md`. Each is the spec for its phase, including a Definition of done.
- **Status and long-term context:** `.claude/memory/` (auto-loaded at session start; see below).

## Stack
Next.js 16.5 (App Router in `src/app`, `cacheComponents: true`) · React 19.3 · TypeScript strict · Tailwind 4 · shadcn (base-nova on `@base-ui/react`, `cn` package) · Drizzle ORM + Neon Postgres (`neon-http`, snake_case) · zod v4 · Auth.js v5 (Phase 2) · UploadThing (Phase 4).

## Commands (pnpm only)
| Task | Command |
|---|---|
| Dev / build / lint / types | `pnpm run dev` · `pnpm run build` · `pnpm run lint` · `pnpm run typecheck` |
| DB | `pnpm run db:generate` · `db:migrate` · `db:seed` · `db:studio` |
| Add a package | `pnpm add <pkg>` (`-D` for dev) |
| One-off CLI | `pnpm dlx <cli>` (e.g. `pnpm dlx shadcn@latest add card`) |

**Never** use `npm install` or `npx`; they would recreate `package-lock.json`. If pnpm's minimum-release-age policy blocks a package, stop and ask the owner.

## Hard rules
1. **Next.js 16.5 differs from your training data.** Read the local docs in `node_modules/next/dist/docs/` (or ask the `next-docs-expert` agent) before writing Next-specific code.
2. **Stay inside the current phase.** Don't build ahead of `prompt/phase-N.md`. Plan and discuss before non-trivial code.
3. **Secrets:** never read, print, or commit `.env.local` values. To check that keys exist, use `grep -oE '^[A-Z_]+=' .env.local`. Append to env files; never overwrite them.
4. **Security boundary:** every server action, route handler that mutates data, and upload route calls `requireAdmin()`. Client components never import `@/auth`, `@/db`, or `src/server/*`.
5. With `cacheComponents`, anything that reads cookies or the session renders inside `<Suspense>`; never add `"use cache"` to it.
6. TypeScript strict, no `any`, named exports (default only where Next requires it). Fix root causes; never weaken checks to make something pass.
7. Commit only when a phase prompt says to or the owner asks. Never push or force-push unless asked.

## Agents (`.claude/agents/`)
| Agent | Use it for |
|---|---|
| `next-docs-expert` | Any Next.js 16.5 API or convention question; answers cite the local docs |
| `code-reviewer` | Reviewing a diff before committing (security, correctness, project rules) |
| `phase-verifier` | Running a phase's Definition of done with evidence |
| `memory-keeper` | Consolidating project memory (the "sleep" cycle) |

## Commands (`.claude/skills/`)
`/phase start N` · `/phase finish N` · `/remember <fact>` · `/recall <topic>` · `/consolidate [end-of-phase N]`

## Memory system
`.claude/memory/` works like human memory. The full protocol is in [.claude/memory/README.md](.claude/memory/README.md).
- **Working** (short-term) → **semantic** (facts and decisions) / **procedural** (gotchas and how-tos) / **episodic** (one story per phase) → **archive** (faded or superseded).
- Every memory line has a salience score: `- [imp:1-5|seen:N|last:PN|date:YYYY-MM-DD|type:T] fact. Why: …`
- **Write** to working memory when the owner states a preference or corrects you (imp 5), or when a decision or non-obvious gotcha comes up (imp 4). Don't record secrets, routine steps, or anything the repo already records.
- **Consolidate** at the end of every phase, when working memory reaches 20 entries (recommended), or at 30 (enforced by the Stop hook).
- Memory is injected automatically at session start and after compaction (SessionStart hook). Owner instructions in the conversation always win over memory.
