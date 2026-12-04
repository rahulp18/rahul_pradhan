import { MailIcon, MapPinIcon } from "lucide-react";
import type { PublicProfile } from "@/db/public-types";
import { SocialLinks } from "@/components/public/social-links";
import { ClassicLink, PanelStack, panelButton } from "./panel-parts";
import { CopyEmailButton } from "./copy-email-button";

export function ContactPanel({ profile }: { profile: PublicProfile }) {
  return (
    <PanelStack>
      <p className="text-pretty text-muted-foreground">
        {profile.availableForWork
          ? "I’m currently open to new opportunities. If you have a project or role in mind, I’d love to hear about it."
          : "I’m not actively looking right now, but I’m always happy to talk about interesting work."}
      </p>
      <div className="flex flex-wrap gap-3">
        <a
          href={`mailto:${profile.email}`}
          className={`${panelButton} bg-primary text-primary-foreground shadow-sm hover:opacity-90`}
        >
          <MailIcon className="size-4" aria-hidden />
          Email me
        </a>
        <CopyEmailButton email={profile.email} />
      </div>
      <p className="text-sm break-all text-muted-foreground">{profile.email}</p>
      <SocialLinks socials={profile.socials} email={profile.email} resumeUrl={null} />
      {profile.location ? (
        <p className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
          <MapPinIcon className="size-4" aria-hidden />
          Based in {profile.location}
        </p>
      ) : null}
      <ClassicLink section="contact" />
    </PanelStack>
  );
}
