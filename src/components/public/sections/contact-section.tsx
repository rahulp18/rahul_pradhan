import type { PublicProfile } from "@/db/public-types";
import { SocialLinks } from "@/components/public/social-links";
import { safeHref } from "@/lib/safe-href";
import { ExternalLinkHint } from "./section-shell";

/**
 * The close: a full block of the first accent with the address as the largest
 * thing in it. The footer continues the same block.
 */
export function ContactSection({ profile }: { profile: PublicProfile }) {
  const resume = profile.resumeUrl ? safeHref(profile.resumeUrl) : null;
  // Sized so the whole address fills the line, however long it is. On a phone a
  // long one breaks before the @ and is sized by its longer half instead.
  const [mailbox = "", domain = ""] = profile.email.split("@");
  const across = (characters: number) => `${(88 / (characters * 0.66)).toFixed(2)}vw`;
  const whole = across(profile.email.length);
  const half = across(Math.max(mailbox.length, domain.length + 1));
  return (
    <section
      id="contact"
      aria-labelledby="contact-heading"
      className="bg-phase-accent pt-20 pb-12 text-phase-accent-foreground sm:pt-28 sm:pb-20 print:bg-transparent print:py-6 print:text-foreground"
    >
      <div className="page-width">
        <h2 id="contact-heading" className="wide max-w-[30ch] text-2xl leading-tight sm:text-3xl">
          {profile.availableForWork
            ? "I’m open to new work. If you have a role or a project in mind, write to me."
            : "I’m not looking right now, but I’m always glad to talk about interesting work."}
        </h2>
        <a
          href={`mailto:${profile.email}`}
          className="display mt-8 block w-fit max-w-full break-words decoration-[0.06em] underline-offset-[0.14em] hover:underline focus-visible:outline-current!"
          style={{ fontSize: `clamp(1.125rem, max(${whole}, min(${half}, 1.75rem)), 6rem)` }}
        >
          {mailbox}
          <wbr />@{domain}
        </a>
        <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-1">
          {resume ? (
            <a
              href={resume}
              target="_blank"
              rel="noopener noreferrer"
              className="text-link inline-flex min-h-10 items-center focus-visible:outline-current!"
            >
              Resume (PDF)
              <ExternalLinkHint />
            </a>
          ) : null}
          <SocialLinks socials={profile.socials} />
        </div>
      </div>
    </section>
  );
}
