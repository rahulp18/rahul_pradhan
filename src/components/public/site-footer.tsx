import { ArrowUpIcon } from "lucide-react";
import { UpdatedAt } from "./updated-at";

/**
 * The page ends on a block of the first accent. On the portfolio the contact
 * section above is the same block, so the two read as one closing panel.
 */
export function SiteFooter({
  name,
  generatedAt,
  email,
}: {
  name: string;
  generatedAt: string;
  email: string | null;
}) {
  return (
    <footer className="bg-phase-accent text-sm text-phase-accent-foreground print:hidden">
      <div className="page-width flex flex-col gap-4 py-8 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <p>
          © {generatedAt.slice(0, 4)} {name}
        </p>
        {email ? (
          <a href={`mailto:${email}`} className="text-link w-fit max-w-full wrap-anywhere focus-visible:outline-current!">
            {email}
          </a>
        ) : null}
        <UpdatedAt iso={generatedAt} />
        <a
          href="#top"
          className="text-link inline-flex w-fit items-center gap-1.5 focus-visible:outline-current!"
        >
          Back to top
          <ArrowUpIcon className="size-4" aria-hidden />
        </a>
      </div>
    </footer>
  );
}
