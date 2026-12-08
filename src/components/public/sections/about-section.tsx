import { Markdown } from "@/components/public/markdown";
import { SocialLinks } from "@/components/public/social-links";
import type { PublicProfile } from "@/db/public-types";
import type { HeroStat } from "@/lib/portfolio-stats";
import { safeHref } from "@/lib/safe-href";
import { ArrowDownIcon, ArrowRightIcon, DownloadIcon, MailIcon, MapPinIcon } from "lucide-react";
import Image from "next/image";
import type { CSSProperties } from "react";
import { CornerTicks, ExternalLinkHint, Monogram } from "./section-shell";

/**
 * Hero.
 *
 * Four layers of depth, back to front: drifting aurora in the phase accent,
 * a fine dot matrix, a diagonal mesh, a coarse blueprint grid, then film
 * grain over all of it. Each layer is masked, so the canvas reads as a
 * sampling field fading into the page rather than as wallpaper.
 *
 * The content opens on a mono HUD strip of live facts - status, location,
 * direct line - before the name, so the first thing a reader meets is
 * verifiable information rather than decoration. The stat rail closes the
 * fold on numbers for the same reason.
 *
 * `data-enter` / `--enter-i` set the first-paint cascade. Scroll reveals are
 * no help above the fold - this screen is already visible when the page loads,
 * so without an explicit sequence the most important view on the site would be
 * the only one that simply appears. The order follows the reading order, the
 * portrait rises with the name rather than after it, and the whole thing is
 * done inside a second.
 */
export function AboutSection({ profile, stats }: { profile: PublicProfile; stats: HeroStat[] }) {
  const resume = profile.resumeUrl ? safeHref(profile.resumeUrl) : null;

  return (
    <section
      id="about"
      aria-labelledby="about-heading"
      /* isolate: the aurora and dot layers below sit at -z-20, and without a
         stacking context here they would paint beneath the page background
         and never be seen. .bg-grain's ::after depends on the same thing. */
      className="bg-grain relative isolate scroll-mt-28 overflow-hidden"
    >
      <div aria-hidden className="aurora -z-20" />
      <div
        aria-hidden
        className="bg-dots absolute inset-0 -z-20"
        style={{ "--dot-size": "26px" } as CSSProperties}
      />
      <div aria-hidden className="absolute inset-x-0 bottom-0 -z-20 h-40 bg-gradient-to-b from-transparent to-phase-bg" />

      <div className="mx-auto w-full max-w-6xl px-5 pt-10 pb-14 sm:px-8 sm:pt-14 sm:pb-20">
        {/* HUD: the live facts, stated before anything is claimed. */}
        <div
          data-enter
          style={{ "--enter-i": 0 } as CSSProperties}
          className="hud mono-data w-fit max-w-full text-[0.6875rem] text-muted-foreground uppercase"
        >
          <span className="inline-flex items-center gap-2 text-phase-accent">
            <span className="status-dot" aria-hidden />
            {profile.availableForWork ? "Available for work" : "Currently engaged"}
          </span>
          {profile.location ? (
            <>
              <span aria-hidden className="hidden h-3 w-px bg-border sm:block" />
              <span className="inline-flex items-center gap-1.5">
                <MapPinIcon className="size-3" aria-hidden />
                {profile.location}
              </span>
            </>
          ) : null}
          <span aria-hidden className="hidden h-3 w-px bg-border sm:block" />
          <a
            href={`mailto:${profile.email}`}
            className="inline-flex min-w-0 items-center gap-1.5 rounded-sm outline-none transition-colors hover:text-phase-accent focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <MailIcon className="size-3 shrink-0" aria-hidden />
            <span className="truncate normal-case">{profile.email}</span>
          </a>
        </div>

        <div className="mt-10 grid items-center gap-12 sm:mt-14 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] md:gap-16">
          <div className="min-w-0">
            <div data-enter style={{ "--enter-i": 1 } as CSSProperties} className="flex items-center gap-3">
              <span className="index-tag">00</span>
              <span aria-hidden className="h-px w-8 bg-border" />
              <p className="eyebrow text-muted-foreground/80">Profile</p>
            </div>

            <h1
              id="about-heading"
              data-enter
              style={{ "--enter-i": 2 } as CSSProperties}
              className="display mt-6 text-[clamp(2.5rem,8.5vw,5rem)] text-balance sm:mt-7"
            >
              <span className="text-gradient">{profile.fullName}</span>
            </h1>

            <p
              data-enter
              style={{ "--enter-i": 3 } as CSSProperties}
              className="mt-5 max-w-xl text-lg text-pretty text-muted-foreground sm:text-2xl sm:leading-9"
            >
              {profile.headline}
            </p>

            {profile.bio ? (
              <div data-enter style={{ "--enter-i": 4 } as CSSProperties}>
                <Markdown topLevel={2} className="mt-7 max-w-xl border-l border-border/70 pl-5 text-base/7">
                  {profile.bio}
                </Markdown>
              </div>
            ) : null}

            <div
              data-enter
              style={{ "--enter-i": 5 } as CSSProperties}
              className="mt-9 flex flex-wrap items-center gap-3 print:hidden"
            >
              {resume ? (
                <a
                  href={resume}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group inline-flex min-h-12 items-center gap-2 rounded-full bg-primary px-6 text-sm font-medium text-primary-foreground shadow-[var(--elev-2)] transition duration-300 hover:-translate-y-0.5 hover:shadow-[var(--elev-3)] focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                >
                  <DownloadIcon
                    className="size-4 transition-transform duration-300 group-hover:translate-y-0.5"
                    aria-hidden
                  />
                  Download resume
                  <ExternalLinkHint />
                </a>
              ) : null}
              <a
                href="#projects"
                className="group inline-flex min-h-12 items-center gap-2 rounded-full border border-border bg-card/70 px-6 text-sm font-medium backdrop-blur-sm transition duration-300 hover:-translate-y-0.5 hover:border-phase-accent/40 hover:text-phase-accent focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
              >
                View selected work
                <ArrowRightIcon
                  className="size-4 transition-transform duration-300 group-hover:translate-x-0.5"
                  aria-hidden
                />
              </a>
            </div>

            <div
              data-enter
              style={{ "--enter-i": 6 } as CSSProperties}
              className="mt-9 flex justify-start print:hidden"
            >
              <SocialLinks socials={profile.socials} email={profile.email} resumeUrl={profile.resumeUrl} align="start" />
            </div>
          </div>

          {/* Portrait: glow, conic accent ring, framed plate, registration marks. */}
          <div
            data-enter="portrait"
            style={{ "--enter-i": 2 } as CSSProperties}
            className="order-first mx-auto w-fit md:order-none md:mr-0 md:ml-auto"
          >
            <div className="relative">
              <div
                aria-hidden
                className="absolute -inset-8 rounded-full bg-[radial-gradient(closest-side,var(--phase-glow),transparent)] blur-2xl"
              />
              <div
                aria-hidden
                className="absolute -inset-[3px] rounded-[2.25rem] bg-[conic-gradient(from_160deg,var(--phase-accent),transparent_30%,transparent_62%,var(--phase-accent))] opacity-50 blur-[3px]"
              />
              <div className="panel relative rounded-[2.25rem] p-2 shadow-[var(--elev-3)]">
                <div className="relative aspect-square w-52 overflow-hidden rounded-[1.75rem] bg-muted sm:w-64 md:w-72">
                  {profile.avatarUrl ? (
                    <Image
                      src={profile.avatarUrl}
                      alt={`Photo of ${profile.fullName}`}
                      fill
                      sizes="(min-width: 768px) 288px, (min-width: 640px) 256px, 208px"
                      preload
                      className="object-cover"
                    />
                  ) : (
                    <Monogram name={profile.fullName} className="size-full rounded-[1.75rem] text-6xl ring-0" />
                  )}
                  <div
                    aria-hidden
                    className="absolute inset-0 bg-gradient-to-t from-foreground/10 via-transparent to-transparent"
                  />
                  <CornerTicks className="[--tick-inset:0.75rem] [--tick-len:12px]" />
                </div>
              </div>
              {stats[0] ? (
                <div className="panel panel-glass absolute -bottom-5 -left-4 rounded-2xl px-4 py-3 shadow-[var(--elev-2)] sm:-left-8">
                  <p className="mono-data text-2xl font-medium text-phase-accent">{stats[0].value}</p>
                  <p className="eyebrow mt-1 text-muted-foreground">{stats[0].label}</p>
                </div>
              ) : null}
            </div>
          </div>
        </div>

        {/* Instrument rail: every number the portfolio can actually prove. */}
        {stats.length > 1 ? (
          <dl className="reveal-item mt-20 grid grid-cols-2 gap-px overflow-hidden rounded-3xl bg-border/70 shadow-[var(--elev-1)] sm:mt-24 sm:grid-cols-4">
            {stats.map((s) => (
              <div
                key={s.label}
                className="group relative bg-card/70 px-5 py-6 backdrop-blur-sm transition-colors duration-300 hover:bg-card sm:px-7 sm:py-8"
              >
                <dt className="eyebrow text-muted-foreground">{s.label}</dt>
                <dd className="mono-data mt-2.5 text-3xl font-medium tracking-tight sm:text-4xl">{s.value}</dd>
                <span
                  aria-hidden
                  className="mt-4 block h-px w-8 bg-phase-accent/50 transition-all duration-500 group-hover:w-16"
                />
              </div>
            ))}
          </dl>
        ) : null}

        <div data-enter style={{ "--enter-i": 7 } as CSSProperties} className="mt-14 hidden justify-center sm:flex print:hidden">
          <a
            href="#projects"
            aria-label="Scroll to selected work"
            className="group grid size-11 place-items-center rounded-full border border-border bg-card/60 text-muted-foreground backdrop-blur-sm transition-colors hover:border-phase-accent/40 hover:text-phase-accent focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            <ArrowDownIcon className="size-4 motion-safe:animate-bounce" aria-hidden />
          </a>
        </div>
      </div>
    </section>
  );
}
