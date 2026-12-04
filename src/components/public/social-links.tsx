import type { ReactNode } from "react";
import { FileTextIcon, GlobeIcon, MailIcon } from "lucide-react";

const svgProps = {
  viewBox: "0 0 24 24",
  fill: "currentColor",
  className: "size-5",
  "aria-hidden": true,
} as const;

const GithubIcon = () => (
  <svg {...svgProps}>
    <path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.05-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.78 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.42-2.69 5.39-5.25 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z" />
  </svg>
);
const LinkedinIcon = () => (
  <svg {...svgProps}>
    <path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28ZM5.34 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12ZM7.12 20.45H3.56V9h3.56v11.45ZM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0Z" />
  </svg>
);
const XIcon = () => (
  <svg {...svgProps}>
    <path d="M18.24 2.25h3.31l-7.23 8.26 8.5 11.24h-6.66l-5.21-6.82-5.97 6.82H1.67l7.73-8.84L1.25 2.25h6.83l4.71 6.23 5.45-6.23Zm-1.16 17.52h1.83L7.08 4.13H5.12l11.96 15.64Z" />
  </svg>
);

type LinkItem = { key: string; label: string; href: string; icon: ReactNode };

function iconFor(key: string): { label: string; icon: ReactNode } {
  switch (key) {
    case "github":
      return { label: "GitHub", icon: <GithubIcon /> };
    case "linkedin":
      return { label: "LinkedIn", icon: <LinkedinIcon /> };
    case "twitter":
      return { label: "X (Twitter)", icon: <XIcon /> };
    case "website":
      return { label: "Website", icon: <GlobeIcon className="size-5" aria-hidden /> };
    default:
      return { label: key, icon: <GlobeIcon className="size-5" aria-hidden /> };
  }
}

export function SocialLinks({
  socials,
  email,
  resumeUrl,
  align = "center",
}: {
  socials: Record<string, string>;
  email: string;
  resumeUrl: string | null;
  /** "start" in the left-aligned hero, "center" in the contact panel. */
  align?: "start" | "center";
}) {
  const items: LinkItem[] = Object.entries(socials).map(([key, href]) => ({
    key,
    href,
    ...iconFor(key),
  }));
  items.push({
    key: "email",
    label: "Email",
    href: `mailto:${email}`,
    icon: <MailIcon className="size-5" aria-hidden />,
  });
  if (resumeUrl) {
    items.push({
      key: "resume",
      label: "Resume (PDF)",
      href: resumeUrl,
      icon: <FileTextIcon className="size-5" aria-hidden />,
    });
  }
  return (
    <ul className={`flex flex-wrap items-center gap-2.5 ${align === "start" ? "justify-start" : "justify-center"}`}>
      {items.map((i) => (
        <li key={i.key}>
          <a
            href={i.href}
            aria-label={i.label}
            title={i.label}
            target={i.href.startsWith("mailto:") ? undefined : "_blank"}
            rel="noopener noreferrer"
            className="grid size-11 place-items-center rounded-full border border-border/80 bg-card/70 text-muted-foreground shadow-[var(--elev-1)] outline-none backdrop-blur-sm transition duration-300 hover:-translate-y-1 hover:border-phase-accent/40 hover:text-phase-accent hover:shadow-[var(--elev-2)] focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {i.icon}
          </a>
        </li>
      ))}
    </ul>
  );
}
