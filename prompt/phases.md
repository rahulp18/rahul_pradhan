# Portfolio Build Phases

Each phase builds on the previous one. Finish and verify a phase before starting the next.

## Phase 1: Project Foundation & Database
- Read Next.js 16.5 docs in `node_modules/next/dist/docs/` (caching, `"use cache"`, async params)
- Set up folder structure (`src/app`, `src/db`, `src/server`, `src/three`, `src/theme`, `src/store`)
- Install core deps: drizzle-orm, drizzle-kit, @neondatabase/serverless, zod
- Create Neon Postgres DB and `.env` (`DATABASE_URL`) + `.env.example`
- Write Drizzle schema: profile, experience, education, project, skill, certification, achievement, guideScript
- Common fields: `id`, `order`, `createdAt`, `updatedAt`
- Run first migration and add a seed script with sample resume data
- Typed query helpers in `src/db/queries.ts`

## Phase 2: Authentication (Single Admin)
- Install Auth.js v5 + Drizzle adapter; add auth tables to schema
- GitHub and/or Google OAuth providers
- `signIn` callback allows only `ADMIN_EMAIL`
- `/admin/login` page and sign-out
- Protected `/admin` layout + `requireAdmin()` helper for server actions
- Verify: non-admin account is rejected

## Phase 3: Admin Dashboard: Content CRUD
- Admin shell: sidebar, sections for Profile, Experience, Education, Projects, Skills, Certifications, Guide Script
- Forms with react-hook-form + zod (same schema validates server actions)
- Server actions for create / update / delete, each auth-checked
- Drag-and-drop reordering (`order` field)
- Markdown fields for bio and descriptions
- Toasts, loading and error states

## Phase 4: Image Uploads (UploadThing)
- Install uploadthing + @uploadthing/react; add `UPLOADTHING_TOKEN`
- File routes: avatar, company/school logo, project cover + gallery
- Admin-only middleware on every upload route
- Save `url` + `key` in DB; delete old file from UploadThing on replace or remove
- Configure `next/image` remote patterns

## Phase 5: Data Caching & Public Data Layer
- Public read queries with `"use cache"` + `cacheTag('portfolio')`
- Call `revalidateTag` from admin actions so edits show instantly
- Single `getPortfolio()` used by both classic and 3D views

## Phase 6: Time-Based Theme System
- `getTimePhase()`: dawn / morning / afternoon / evening / night from the device's local time
- Show visitor's timezone (e.g. "Good evening from Asia/Kolkata")
- Design tokens per phase as CSS variables (minimal black/white base + phase accent)
- No-flash inline script sets `data-phase` on `<html>` before paint
- Manual switcher: Auto / Light / Dark / any phase, saved in localStorage
- Re-check phase every few minutes; smooth color transitions
- Export phase values for the 3D scene (sky, sun, fog, light intensity)

## Phase 7: Classic 2D Portfolio (Skip Tour)
- `/classic`: minimal, server-rendered resume page using all sections
- Project detail page `/projects/[slug]`
- SEO: metadata, Open Graph image, JSON-LD `Person`
- Responsive and accessible
- Site is shippable at this point

## Phase 8: 3D Scene Foundation
- Install three, @react-three/fiber, @react-three/drei
- Client-only, lazy-loaded `<TourCanvas>` with loading screen (progress %)
- Minimal environment: floor, fog, soft shadows
- 6 stations in an arc: About, Experience, Education, Projects, Skills, Contact
- Lighting driven by the time-phase theme
- Camera rig with smooth GSAP moves between stations
- Zustand store for tour state (current station, guide state)

## Phase 9: The Robot Tour Guide
- Pick a CC0 rigged robot GLB + Mixamo clips (idle, wave, walk, turn, point, talk)
- Compress with gltf-transform (Draco/Meshopt, KTX2/WebP textures)
- Load with `useGLTF` / `useAnimations`; crossfade between clips
- State machine: idle → greet → walk → arrive/point → talk → idle
- Robot walks to the selected station; head looks at visitor
- Speech bubble with typewriter text from `guideScript`

## Phase 10: Visitor Interaction & Content Panels
- Welcome flow: robot waves and asks "What would you like to see?"
- Option chips (real buttons, keyboard accessible)
- Station content panels via drei `<Html>` with animated entry
- Deep links: `?station=projects`
- "Skip tour" button to `/classic`
- Optional voice (speechSynthesis), off by default

## Phase 11: Performance, Fallbacks & Polish
- Adaptive DPR, PerformanceMonitor, demand frameloop when idle
- Auto-suggest classic view: no WebGL, reduced motion, low-memory device
- Mobile layout and touch controls for the 3D view
- Subtle post-processing (bloom at night) only on capable devices
- Lighthouse and FPS testing on laptop + mid-range Android

## Phase 12: Deployment
- Deploy to Vercel; set all env vars
- Run production migrations
- OAuth callback URLs for production domain
- Custom domain, analytics, error monitoring
- Final end-to-end check: admin edit → live site update

## Phase 13: Futuristic Mansion Environment (owner request, 2026-12-04)
Replaces the open station arc with an interior. Built on the existing robot, store, panels and CMS -
nothing from Phases 1-10 was rebuilt, and no dependencies were added.
- Rotunda plan in `src/three/mansion/`: atrium, ring corridor (the robot's existing walk track),
  six alcove rooms, curved back wall, glass facade across the entrance, ceiling with an oculus
- Per-room identity: name, hue (electric-blue -> violet sweep) and its own feature geometry
  (`niche`, `timeline`, `archive`, `plinths`, `workbench`, `garden`)
- Third-person camera that trails the robot while it walks, then settles into the station pose
- Time-of-day theme kept; all five phases retuned into the navy/violet band
- Removed: `src/three/environment/ground.tsx` (the mansion owns the floor)

## Phase 14: Evidence over Inventory (owner request, 2026-12-05)
Specced in `prompt/phase-14.md`, not started. Closes the three content-architecture gaps on
`/classic` that no amount of styling can close, because the data does not exist yet.
- `project.highlights` (mirrors `experience.highlights`) so a project card leads with an
  outcome instead of a tech chip list
- A `metric` table of owner-authored hero numbers; derived counts become the fallback and
  "Technologies used" is dropped outright
- A `note` table plus `/notes/[slug]`: a writing surface, the strongest missing proof of the
  "knowledgeable person" half of the brief
