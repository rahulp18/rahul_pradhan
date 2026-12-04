import { Markdown } from "@/components/public/markdown";
import { SocialLinks } from "@/components/public/social-links";
import type { PublicProfile } from "@/db/public-types";
import type { HeroStat } from "@/lib/portfolio-stats";
import { safeHref } from "@/lib/safe-href";
import { ArrowDownIcon, ArrowRightIcon, DownloadIcon, MapPinIcon, SparklesIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";
import { ExternalLinkHint, Monogram } from "./section-shell";

/**
 * Hero.
 *
 * Three layers of depth, back to front: drifting aurora in the phase accent,
 * a masked blueprint grid, then film grain over both. The content sits on a
 * two-column asymmetric grid (text gets the long measure, the portrait the
 * short one) and the stat rail closes the block so the fold ends on a fact
 * rather than on whitespace.
 */
export function AboutSection({ profile, stats }: { profile: PublicProfile; stats: HeroStat[] }) {
  const resume = profile.resumeUrl ? safeHref(profile.resumeUrl) : null;

  return (
    <section
      id="about"
      aria-labelledby="about-heading"
      className="bg-grain relative  scroll-mt-28 overflow-hidden"
    >
      <div aria-hidden className="aurora -z-20" />
      <div
        aria-hidden
        className="bg-grid absolute inset-0 -z-20"
        style={{ "--grid-size": "72px" } as CSSProperties}
      />
      <div aria-hidden className="absolute inset-x-0 bottom-0 -z-20 h-40 bg-gradient-to-b from-transparent to-phase-bg" />

      <div className="mx-auto w-full max-w-6xl px-5 pt-16 pb-14 sm:px-8 sm:pt-24 sm:pb-20">
        <div className="grid items-center gap-12 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] md:gap-16">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <p className="eyebrow text-phase-accent">Portfolio</p>
              <span aria-hidden className="h-px w-8 bg-border" />
              {profile.availableForWork ? (
                <span className="eyebrow inline-flex items-center gap-2 rounded-full border border-phase-accent/25 bg-phase-accent-soft/70 px-3 py-1.5 text-phase-accent backdrop-blur-sm">
                  <span className="relative flex size-1.5" aria-hidden>
                    <span className="absolute inline-flex size-full animate-ping rounded-full bg-phase-accent opacity-60" />
                    <span className="relative inline-flex size-1.5 rounded-full bg-phase-accent" />
                  </span>
                  Available for work
                </span>
              ) : null}
            </div>

            <h1
              id="about-heading"
              className="display mt-6 text-[clamp(2.5rem,8.5vw,5rem)] text-balance sm:mt-7"
            >
              <span className="text-gradient">{profile.fullName}</span>
            </h1>

            <p className="mt-5 max-w-xl text-lg text-pretty text-muted-foreground sm:text-2xl sm:leading-9">
              {profile.headline}
            </p>

            {profile.location ? (
              <p className="mt-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                <MapPinIcon className="size-4 text-phase-accent" aria-hidden />
                {profile.location}
              </p>
            ) : null}

            {profile.bio ? (
              <Markdown topLevel={2} className="mt-7 max-w-xl text-base/7">
                {profile.bio}
              </Markdown>
            ) : null}

            <div className="mt-9 flex flex-wrap items-center gap-3 print:hidden">
              {resume ? (
                <a
                  href={resume}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group inline-flex min-h-12 items-center gap-2 rounded-full bg-primary px-6 text-sm font-medium text-primary-foreground shadow-[var(--elev-2)] transition duration-300 hover:-translate-y-0.5 hover:shadow-[var(--elev-3)] focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                >
                  <DownloadIcon className="size-4 transition-transform duration-300 group-hover:translate-y-0.5" aria-hidden />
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
              <Link
                href="/"
                className="inline-flex min-h-12 items-center gap-2 rounded-full px-4 text-sm font-medium text-muted-foreground transition-colors hover:text-phase-accent focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
              >
                <SparklesIcon className="size-4" aria-hidden />
                Take the 3D tour
              </Link>
            </div>

            <div className="mt-9 flex justify-start print:hidden">
              <SocialLinks socials={profile.socials} email={profile.email} resumeUrl={profile.resumeUrl} align="start" />
            </div>
          </div>

          {/* Portrait: glow, conic accent ring, framed plate. */}
          <div className="order-first mx-auto w-fit md:order-none md:mr-0 md:ml-auto">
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
                </div>
              </div>
              {stats[0] ? (
                <div className="panel panel-glass absolute -bottom-5 -left-4 rounded-2xl px-4 py-3 shadow-[var(--elev-2)] sm:-left-8">
                  <p className="display text-2xl text-phase-accent">{stats[0].value}</p>
                  <p className="eyebrow mt-1 text-muted-foreground">{stats[0].label}</p>
                </div>
              ) : null}
            </div>
          </div>
        </div>

        {stats.length > 1 ? (
          <dl className="mt-20 grid grid-cols-2 gap-px overflow-hidden rounded-3xl bg-border/70 shadow-[var(--elev-1)] sm:mt-24 sm:grid-cols-4">
            {stats.map((s) => (
              <div key={s.label} className="bg-card/70 px-5 py-6 backdrop-blur-sm sm:px-7 sm:py-8">
                <dt className="eyebrow text-muted-foreground">{s.label}</dt>
                <dd className="display mt-2.5 text-3xl sm:text-4xl">{s.value}</dd>
              </div>
            ))}
          </dl>
        ) : null}

        <div className="mt-14 hidden justify-center sm:flex print:hidden">
          <a
            href="#experience"
            aria-label="Scroll to experience"
            className="group grid size-11 place-items-center rounded-full border border-border bg-card/60 text-muted-foreground backdrop-blur-sm transition-colors hover:border-phase-accent/40 hover:text-phase-accent focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            <ArrowDownIcon className="size-4 motion-safe:animate-bounce" aria-hidden />
          </a>
        </div>
      </div>
    </section>
  );
}
