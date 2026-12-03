import { safeHref } from "@/lib/safe-href";
import Image from "next/image";
import { DownloadIcon, MapPinIcon } from "lucide-react";
import type { PublicProfile } from "@/db/public-types";
import { Markdown } from "@/components/public/markdown";
import { ExternalLinkHint, Monogram } from "./section-shell";

export function AboutSection({ profile }: { profile: PublicProfile }) {
  return (
    <section id="about" aria-labelledby="about-heading" className="relative scroll-mt-24 overflow-hidden py-14 sm:py-24">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[28rem] bg-gradient-to-b from-phase-accent-soft to-transparent"
      />
      <div className="relative mx-auto grid w-full max-w-5xl items-center gap-10 px-5 sm:px-8 md:grid-cols-[auto_1fr] md:gap-14">
        <div className="relative mx-auto md:mx-0">
          <div
            aria-hidden
            className="absolute -inset-10 rounded-full bg-[radial-gradient(closest-side,var(--phase-glow),transparent)]"
          />
          <div className="relative size-40 overflow-hidden rounded-full border-4 border-background bg-muted shadow-lg ring-1 ring-border sm:size-48">
            {profile.avatarUrl ? (
              <Image
                src={profile.avatarUrl}
                alt={`Photo of ${profile.fullName}`}
                fill
                sizes="(min-width: 640px) 192px, 160px"
                preload
                className="object-cover"
              />
            ) : (
              <Monogram name={profile.fullName} className="size-full rounded-full text-5xl" />
            )}
          </div>
        </div>

        <div className="min-w-0 text-center md:text-left">
          <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-6xl">{profile.fullName}</h1>
          <p className="mt-3 text-lg text-muted-foreground text-balance sm:text-xl">{profile.headline}</p>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-3 text-sm md:justify-start">
            {profile.location ? (
              <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                <MapPinIcon className="size-4" aria-hidden />
                {profile.location}
              </span>
            ) : null}
            {profile.availableForWork ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-phase-accent/30 bg-phase-accent-soft px-3 py-1 text-xs font-medium text-phase-accent">
                <span className="size-1.5 rounded-full bg-phase-accent" aria-hidden />
                Available for work
              </span>
            ) : null}
          </div>

          {profile.bio ? <Markdown topLevel={2} className="mt-6 max-w-2xl text-left">{profile.bio}</Markdown> : null}

          {profile.resumeUrl ? (
            <a
              href={safeHref(profile.resumeUrl) ?? undefined}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-7 inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground shadow-sm transition hover:-translate-y-0.5 hover:shadow-md focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none print:hidden"
            >
              <DownloadIcon className="size-4" aria-hidden />
              Download resume
              <ExternalLinkHint />
            </a>
          ) : null}
        </div>
      </div>
    </section>
  );
}
