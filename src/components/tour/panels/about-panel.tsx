import Image from "next/image";
import { DownloadIcon, MapPinIcon } from "lucide-react";
import type { PublicProfile } from "@/db/public-types";
import { Markdown } from "@/components/public/markdown";
import { SocialLinks } from "@/components/public/social-links";
import { ExternalLinkHint, Monogram } from "@/components/public/sections/section-shell";
import { safeHref } from "@/lib/safe-href";
import { ClassicLink, PanelStack, panelButton } from "./panel-parts";

export function AboutPanel({ profile }: { profile: PublicProfile }) {
  return (
    <PanelStack>
      <div className="flex items-center gap-4">
        <div className="relative size-20 shrink-0 overflow-hidden rounded-full border bg-muted ring-1 ring-border">
          {profile.avatarUrl ? (
            <Image
              src={profile.avatarUrl}
              alt={`Photo of ${profile.fullName}`}
              fill
              sizes="80px"
              unoptimized
              className="object-cover"
            />
          ) : (
            <Monogram name={profile.fullName} className="size-full rounded-full text-2xl" />
          )}
        </div>
        <div className="min-w-0">
          <h3 className="text-xl font-semibold tracking-tight break-words">{profile.fullName}</h3>
          <p className="text-sm text-muted-foreground break-words">{profile.headline}</p>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
            {profile.location ? (
              <span className="inline-flex items-center gap-1 text-muted-foreground">
                <MapPinIcon className="size-3.5" aria-hidden />
                {profile.location}
              </span>
            ) : null}
            {profile.availableForWork ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-phase-accent/30 bg-phase-accent-soft px-2.5 py-0.5 font-medium text-phase-accent">
                <span className="size-1.5 rounded-full bg-phase-accent" aria-hidden />
                Open to work
              </span>
            ) : null}
          </div>
        </div>
      </div>
      {profile.bio ? (
        <Markdown topLevel={3} className="text-sm">
          {profile.bio}
        </Markdown>
      ) : null}
      <SocialLinks socials={profile.socials} email={profile.email} resumeUrl={null} />
      {profile.resumeUrl ? (
        <a
          href={safeHref(profile.resumeUrl) ?? undefined}
          target="_blank"
          rel="noopener noreferrer"
          className={`${panelButton} bg-primary text-primary-foreground shadow-sm hover:opacity-90`}
        >
          <DownloadIcon className="size-4" aria-hidden />
          Download resume
          <ExternalLinkHint />
        </a>
      ) : null}
      <ClassicLink section="about" />
    </PanelStack>
  );
}
