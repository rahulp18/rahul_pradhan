import { ArrowUpIcon } from "lucide-react";
import { UpdatedAt } from "./updated-at";

export function SiteFooter({ name, generatedAt }: { name: string; generatedAt: string }) {
  return (
    <footer className="border-t py-8 text-sm text-muted-foreground">
      <div className="mx-auto flex w-full max-w-5xl flex-col items-center justify-between gap-3 px-5 sm:flex-row sm:px-8">
        <p>
          © {generatedAt.slice(0, 4)} {name}
        </p>
        <UpdatedAt iso={generatedAt} />
        <a
          href="#top"
          className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 print:hidden"
        >
          <ArrowUpIcon className="size-4" aria-hidden />
          Back to top
        </a>
      </div>
    </footer>
  );
}
