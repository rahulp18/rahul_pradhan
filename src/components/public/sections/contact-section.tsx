import { MailIcon } from "lucide-react";
import type { PublicProfile } from "@/db/public-types";
import { SocialLinks } from "@/components/public/social-links";
import { SectionShell } from "./section-shell";

export function ContactSection({ profile }: { profile: PublicProfile }) {
  return (
    <SectionShell id="contact" eyebrow="Get in touch" title="Let’s work together">
      <div className="rounded-3xl border bg-phase-accent-soft/60 p-8 text-center sm:p-12">
        <p className="mx-auto max-w-xl text-pretty text-muted-foreground">
          {profile.availableForWork
            ? "I’m currently open to new opportunities. If you have a project or role in mind, I’d love to hear about it."
            : "I’m not actively looking right now, but I’m always happy to talk about interesting work."}
        </p>
        <a
          href={`mailto:${profile.email}`}
          className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-6 text-sm font-medium text-primary-foreground shadow-sm transition hover:-translate-y-0.5 hover:shadow-md focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          <MailIcon className="size-4" aria-hidden />
          <span className="break-all">{profile.email}</span>
        </a>
        <div className="mt-8">
          <SocialLinks socials={profile.socials} email={profile.email} resumeUrl={profile.resumeUrl} />
        </div>
        {profile.location ? <p className="mt-6 text-sm text-muted-foreground">Based in {profile.location}</p> : null}
      </div>
    </SectionShell>
  );
}
