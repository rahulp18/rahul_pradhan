import Image from "next/image";
import Link from "next/link";
import { MapPinIcon } from "lucide-react";
import type { PublicProfile } from "@/db/public-types";
import { SocialLinks } from "@/components/public/social-links";
import { Greeting } from "@/components/theme/greeting";
import { ThemeSwitcher } from "@/components/theme/theme-switcher";
import { UpdatedAt } from "@/components/public/updated-at";

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
}

export function Landing({ profile, generatedAt }: { profile: PublicProfile | null; generatedAt: string }) {

  return (
    <div id="landing-root" className="relative flex min-h-screen flex-col overflow-hidden bg-phase-bg">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-96 bg-gradient-to-b from-phase-accent-soft to-transparent"
      />
      <div className="fixed right-4 top-4 z-20 sm:right-6 sm:top-6">
        <ThemeSwitcher />
      </div>
      <main className="relative z-10 mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center gap-6 px-6 py-16 text-center">
        {profile ? (
          <>
            <Greeting />

            <div className="relative">
              <div
                aria-hidden
                className="absolute -inset-10 rounded-full bg-[radial-gradient(closest-side,var(--phase-glow),transparent)]"
              />
            <div className="relative size-32 overflow-hidden rounded-full border-4 border-background bg-muted shadow-lg ring-1 ring-border">
              {profile.avatarUrl ? (
                <Image
                  src={profile.avatarUrl}
                  alt={`Photo of ${profile.fullName}`}
                  fill
                  sizes="128px"
                  preload
                  className="object-cover"
                />
              ) : (
                <span className="grid size-full place-items-center text-3xl font-semibold text-muted-foreground">
                  {initials(profile.fullName)}
                </span>
              )}
            </div>
            </div>

            <div className="flex flex-col items-center gap-3">
              <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
                {profile.fullName}
              </h1>
              <p className="max-w-lg text-lg text-muted-foreground">{profile.headline}</p>
              <div className="flex flex-wrap items-center justify-center gap-2 text-sm">
                {profile.location ? (
                  <span className="inline-flex items-center gap-1 text-muted-foreground">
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
            </div>

            <SocialLinks
              socials={profile.socials}
              email={profile.email}
              resumeUrl={profile.resumeUrl}
            />

            <p className="mt-4 text-sm text-muted-foreground">
              The interactive 3D tour needs a WebGL-capable browser. The classic view works everywhere.
            </p>
            <Link
              href="/classic"
              className="-mt-2 inline-flex min-h-11 items-center rounded-full text-sm font-medium text-phase-accent underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              View classic portfolio →
            </Link>
          </>
        ) : (
          <div className="flex flex-col items-center gap-2">
            <h1 className="text-4xl font-semibold tracking-tight">Coming soon</h1>
            <p className="text-muted-foreground">This portfolio is being put together.</p>
          </div>
        )}
      </main>

      <footer className="relative z-10 py-6 text-center text-xs text-muted-foreground">
        <UpdatedAt iso={generatedAt} />
      </footer>
    </div>
  );
}
