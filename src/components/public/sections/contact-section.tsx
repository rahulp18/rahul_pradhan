import type { CSSProperties } from "react";
import { MailIcon, MapPinIcon } from "lucide-react";
import type { PublicProfile } from "@/db/public-types";
import { SocialLinks } from "@/components/public/social-links";
import { SectionShell } from "./section-shell";

/**
 * Closing call to action. The only full-bleed panel on the page: the hero
 * opens with the aurora and this closes with it, so the page reads as a loop
 * rather than trailing off into a footer.
 */
export function ContactSection({ profile }: { profile: PublicProfile }) {
  return (
    <SectionShell id="contact" index="06" eyebrow="Get in touch" title="Let’s work together">
      <div className="panel bg-grain relative isolate overflow-hidden rounded-3xl p-8 text-center shadow-[var(--elev-2)] sm:p-14">
        <div aria-hidden className="aurora -z-10 opacity-80" />
        <div
          aria-hidden
          className="bg-grid absolute inset-0 -z-10"
          style={
            {
              "--grid-size": "48px",
              "--grid-mask": "radial-gradient(ellipse 70% 80% at 50% 50%, #000 10%, transparent 100%)",
            } as CSSProperties
          }
        />

        <p className="eyebrow text-phase-accent">
          {profile.availableForWork ? "Open to opportunities" : "Always happy to talk"}
        </p>

        <p className="mx-auto mt-5 max-w-2xl text-xl text-pretty sm:text-2xl sm:leading-10">
          {profile.availableForWork
            ? "I’m currently open to new opportunities. If you have a project or a role in mind, I’d love to hear about it."
            : "I’m not actively looking right now, but I’m always happy to talk about interesting work."}
        </p>

        <a
          href={`mailto:${profile.email}`}
          className="group mt-9 inline-flex min-h-13 max-w-full items-center gap-2.5 rounded-full bg-primary px-7 text-sm font-medium text-primary-foreground shadow-[var(--elev-2)] transition duration-300 hover:-translate-y-0.5 hover:shadow-[var(--elev-3)] focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none sm:text-base"
        >
          <MailIcon className="size-4.5 shrink-0 transition-transform duration-300 group-hover:-rotate-6" aria-hidden />
          <span className="min-w-0 truncate">{profile.email}</span>
        </a>

        <div className="mt-10">
          <SocialLinks socials={profile.socials} email={profile.email} resumeUrl={profile.resumeUrl} />
        </div>

        {profile.location ? (
          <p className="mt-8 inline-flex items-center gap-1.5 text-sm text-muted-foreground">
            <MapPinIcon className="size-4" aria-hidden />
            Based in {profile.location}
          </p>
        ) : null}
      </div>
    </SectionShell>
  );
}
