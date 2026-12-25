import { ArrowUpRightIcon } from "lucide-react";
import { cn } from "cn";
import { safeHref } from "@/lib/safe-href";

const LABELS: Record<string, string> = {
  github: "GitHub",
  linkedin: "LinkedIn",
  twitter: "X (Twitter)",
  website: "Website",
};

/** The owner's profiles elsewhere, by name. A word is clearer than a logo and needs no tooltip. */
export function SocialLinks({ socials, className }: { socials: Record<string, string>; className?: string }) {
  const items = Object.entries(socials).flatMap(([key, url]) => {
    const href = safeHref(url);
    return href ? [{ key, href, label: LABELS[key] ?? key }] : [];
  });
  if (items.length === 0) return null;
  return (
    <ul className={cn("flex flex-wrap gap-x-6 gap-y-1", className)}>
      {items.map((item) => (
        <li key={item.key}>
          <a
            href={item.href}
            target="_blank"
            rel="noopener noreferrer"
            className="text-link inline-flex min-h-10 items-center gap-1 focus-visible:outline-current!"
          >
            {item.label}
            <ArrowUpRightIcon className="size-4" aria-hidden />
            <span className="sr-only"> (opens in new tab)</span>
          </a>
        </li>
      ))}
    </ul>
  );
}
