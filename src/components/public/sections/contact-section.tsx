import type { CSSProperties } from "react";
import { MailIcon, MapPinIcon } from "lucide-react";
import type { PublicProfile } from "@/db/public-types";
import { SocialLinks } from "@/components/public/social-links";
import { CornerTicks, SectionShell, SpecRow } from "./section-shell";

/**
 * Closing call to action. The only full-bleed panel on the page: the hero
 * opens with the aurora and this closes with it, so the page reads as a loop
 * rather than trailing off into a footer.
 *
 * The invitation is set in prose and the particulars in a spec sheet beside
 * it. Splitting them is what keeps the ask warm while the details stay
 * scannable - a reader who only wants the address never has to read a
 * paragraph to find it.
 */
export function ContactSection({ profile }: { profile: PublicProfile }) {
  return (
    <SectionShell
      id="contact"
      index="06"
      eyebrow="Get in touch"
      title="Let’s work together"
      meta={profile.availableForWork ? "channel open" : "channel open · not searching"}
    >
      <div className="panel reveal-item bg-grain relative isolate overflow-hidden rounded-3xl shadow-[var(--elev-2)]">
        <div aria-hidden className="aurora -z-10 opacity-80" />
        <div
          aria-hidden
          className="bg-dots absolute inset-0 -z-10"
          style={
            {
              "--dot-size": "20px",
              "--dot-mask": "radial-gradient(ellipse 75% 85% at 50% 50%, #000 5%, transparent 100%)",
            } as CSSProperties
          }
        />
        <div
          aria-hidden
          className="bg-grid absolute inset-0 -z-10"
          style={
            {
              "--grid-size": "72px",
              "--grid-mask": "radial-gradient(ellipse 70% 80% at 50% 50%, #000 10%, transparent 100%)",
            } as CSSProperties
          }
        />
        <CornerTicks className="[--tick-inset:1rem] [--tick-len:14px]" />

        <div className="relative grid gap-10 p-8 sm:p-12 lg:grid-cols-[1.25fr_1fr] lg:gap-16 lg:p-14">
          <div className="min-w-0">
            <p className="eyebrow inline-flex items-center gap-2 text-phase-accent">
              <span className="status-dot" aria-hidden />
              {profile.availableForWork ? "Open to opportunities" : "Always happy to talk"}
            </p>

            <p className="mt-5 max-w-xl text-xl text-pretty sm:text-2xl sm:leading-10">
              {profile.availableForWork
                ? "I’m currently open to new opportunities. If you have a project or a role in mind, I’d love to hear about it."
                : "I’m not actively looking right now, but I’m always happy to talk about interesting work."}
            </p>

            <a
              href={`mailto:${profile.email}`}
              className="group mt-8 inline-flex min-h-13 max-w-full items-center gap-2.5 rounded-full bg-primary px-7 text-sm font-medium text-primary-foreground shadow-[var(--elev-2)] transition duration-300 hover:-translate-y-0.5 hover:shadow-[var(--elev-3)] focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none sm:text-base"
            >
              <MailIcon
                className="size-4.5 shrink-0 transition-transform duration-300 group-hover:-rotate-6"
                aria-hidden
              />
              <span className="min-w-0 truncate">{profile.email}</span>
            </a>
          </div>

          {/* Particulars, as a spec sheet rather than a paragraph. */}
          <div className="min-w-0 lg:border-l lg:border-border/70 lg:pl-12">
            <p className="eyebrow text-muted-foreground/80">Direct lines</p>
            <dl className="mt-5 space-y-3.5">
              <SpecRow label="Email">
                <a
                  href={`mailto:${profile.email}`}
                  className="rounded-sm outline-none transition-colors hover:text-phase-accent focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  {profile.email}
                </a>
              </SpecRow>
              {profile.location ? (
                <SpecRow label="Based in">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPinIcon className="size-3.5 text-phase-accent" aria-hidden />
                    {profile.location}
                  </span>
                </SpecRow>
              ) : null}
              <SpecRow label="Status">{profile.availableForWork ? "Available" : "Engaged"}</SpecRow>
            </dl>

            <div className="mt-8 border-t border-border/70 pt-7">
              <p className="eyebrow mb-4 text-muted-foreground/80">Elsewhere</p>
              <SocialLinks socials={profile.socials} email={profile.email} resumeUrl={profile.resumeUrl} align="start" />
            </div>
          </div>
        </div>
      </div>
    </SectionShell>
  );
}
