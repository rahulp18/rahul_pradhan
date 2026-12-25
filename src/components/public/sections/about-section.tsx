import Image from "next/image";
import { DownloadIcon, MailIcon } from "lucide-react";
import { Markdown } from "@/components/public/markdown";
import { SocialLinks } from "@/components/public/social-links";
import { WorkMap } from "@/components/public/work-map";
import type { PublicProfile } from "@/db/public-types";
import { POSITIONING } from "@/lib/positioning";
import { safeHref } from "@/lib/safe-href";
import type { WorkMapData } from "@/lib/work-map";
import { ExternalLinkHint } from "./section-shell";

/**
 * The opening: one sentence that says who this is, then the evidence for it.
 *
 * The map is the hero image. It holds every project, employer and skill in the
 * portfolio, so the first thing a visitor can touch is the work itself. The
 * photo and the bio follow it, for the reader who wants the person next.
 */
export function AboutSection({ profile, map }: { profile: PublicProfile; map: WorkMapData }) {
  const resume = profile.resumeUrl ? safeHref(profile.resumeUrl) : null;
  // Hyphenated words are kept whole: "full-" stranded at the end of a line reads as a mistake.
  const words = POSITIONING.split(" ");
  const status = [
    profile.availableForWork ? "Available for work" : "Not looking right now",
    profile.location ? `based in ${profile.location}` : null,
  ].filter(Boolean);

  return (
    <section id="about" aria-labelledby="about-heading" className="pt-6 pb-16 sm:pt-10 sm:pb-24">
      <div className="page-width">
        <h1 id="about-heading" className="display max-w-[24ch] text-[clamp(2.25rem,5vw,4.5rem)]">
          I’m <span className="text-phase-accent">{profile.fullName}</span>,
          {words.map((word, i) => (
            <span key={i} className={word.includes("-") ? "whitespace-nowrap" : undefined}>
              {" "}
              {word}
            </span>
          ))}
          .
        </h1>

        <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-4 print:hidden">
          <div className="flex flex-wrap gap-3">
            <a href={`mailto:${profile.email}`} className="action action-solid">
              <MailIcon className="size-4" aria-hidden />
              Email me
            </a>
            {resume ? (
              <a href={resume} target="_blank" rel="noopener noreferrer" className="action">
                <DownloadIcon className="size-4" aria-hidden />
                Resume
                <ExternalLinkHint />
              </a>
            ) : null}
          </div>
          <p className="text-[0.9375rem] text-muted-foreground">{status.join(", ")}.</p>
        </div>

        <WorkMap
          data={map}
          hint="Everything I’ve worked on, placed by what it shares. Select a word to see what it connects to."
          className="mt-10 sm:mt-12 print:hidden"
          fieldClassName="h-[32.5rem] sm:h-[37.5rem] lg:h-[clamp(31.25rem,62svh,40rem)]"
        />

        <div className="mt-16 grid gap-10 sm:mt-24 md:grid-cols-12 md:gap-12">
          {profile.avatarUrl ? (
            <div className="relative aspect-square w-full max-w-64 overflow-hidden rounded-lg bg-phase-second md:col-span-4 md:max-w-none lg:col-span-3">
              <Image
                src={profile.avatarUrl}
                alt={`Photo of ${profile.fullName}`}
                fill
                sizes="(min-width: 1024px) 320px, (min-width: 768px) 33vw, 256px"
                className="object-cover"
              />
            </div>
          ) : null}
          {/* Beside a photo the text stacks. Without one, the headline and the bio share the row. */}
          <div
            className={
              profile.avatarUrl
                ? "space-y-5 md:col-span-8 lg:col-span-9"
                : "grid gap-x-12 gap-y-5 md:col-span-12 lg:grid-cols-[5fr_7fr]"
            }
          >
            <p className="wide max-w-[34ch] text-2xl leading-tight text-balance sm:text-3xl">{profile.headline}</p>
            <div>
              {profile.bio ? (
                <Markdown topLevel={2} className="mb-6 max-w-[62ch] text-lg text-foreground">
                  {profile.bio}
                </Markdown>
              ) : null}
              <SocialLinks socials={profile.socials} className="print:hidden" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
