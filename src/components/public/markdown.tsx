import ReactMarkdown, { type Components } from "react-markdown";
import { cn } from "cn";

const SAFE_PROTOCOL = /^(https?:|mailto:)/i;

/** Allow only http(s), mailto and same-page/relative links. Everything else becomes "". */
function urlTransform(url: string): string {
  if (SAFE_PROTOCOL.test(url)) return url;
  if (url.startsWith("#") || (url.startsWith("/") && !url.startsWith("//"))) return url;
  return "";
}

type Heading = "h2" | "h3" | "h4" | "h5" | "h6";
const LEVELS: Heading[] = ["h2", "h3", "h4", "h5", "h6"];
const HEADING_CLASS = [
  "mt-6 text-xl font-semibold tracking-tight text-foreground",
  "mt-5 text-lg font-semibold tracking-tight text-foreground",
  "mt-4 text-base font-semibold text-foreground",
  "mt-3 text-sm font-semibold text-foreground",
  "mt-3 text-sm font-semibold text-foreground",
];

/** Markdown h1/h2 render at `top` (2 or 3) so the page heading order stays sequential. */
function headings(top: 2 | 3): Components {
  const start = top - 2;
  const make = (md: number): Components["h1"] => {
    const i = Math.min(Math.max(md - 1, 0) + start, 4);
    const Tag = LEVELS[i] as Heading;
    const cls = HEADING_CLASS[i];
    const Heading: Components["h1"] = ({ children }) => <Tag className={cls}>{children}</Tag>;
    Heading.displayName = `MarkdownHeading${md}`;
    return Heading;
  };
  return { h1: make(1), h2: make(1), h3: make(2), h4: make(3), h5: make(4), h6: make(5) };
}

const baseComponents: Components = {
  p: ({ children }) => <p className="leading-7 text-pretty [&:not(:first-child)]:mt-3">{children}</p>,
  ul: ({ children }) => <ul className="my-3 ml-5 list-disc space-y-1.5 marker:text-phase-accent">{children}</ul>,
  ol: ({ children }) => <ol className="my-3 ml-5 list-decimal space-y-1.5 marker:text-muted-foreground">{children}</ol>,
  li: ({ children }) => <li className="pl-1 leading-7">{children}</li>,
  blockquote: ({ children }) => (
    <blockquote className="my-4 border-l-2 border-phase-accent/60 pl-4 text-muted-foreground italic">{children}</blockquote>
  ),
  code: ({ children }) => (
    <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[0.9em] break-words">{children}</code>
  ),
  pre: ({ children }) => <pre className="my-4 overflow-x-auto rounded-lg bg-muted p-4 text-sm">{children}</pre>,
  hr: () => <hr className="my-6 border-border" />,
  a: ({ href, children }) => {
    const external = Boolean(href && /^https?:/i.test(href));
    return (
      <a
        href={href}
        {...(external ? { target: "_blank", rel: "noopener noreferrer" } : { rel: "noopener noreferrer" })}
        className="font-medium text-foreground underline decoration-border underline-offset-4 transition-colors hover:text-phase-accent hover:decoration-phase-accent focus-visible:rounded-sm focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
      >
        {children}
        {external ? <span className="sr-only"> (opens in new tab)</span> : null}
      </a>
    );
  },
};

/** Safe markdown: no raw HTML (no rehype-raw), no images, restricted link protocols. */
export function Markdown({
  children,
  className,
  topLevel = 3,
}: {
  children: string;
  className?: string;
  /** Heading level for markdown `#`/`##`: 2 when directly under the page h1, 3 inside a section with an h2. */
  topLevel?: 2 | 3;
}) {
  return (
    <div className={cn("min-w-0 break-words text-muted-foreground", className)}>
      <ReactMarkdown
        components={{ ...baseComponents, ...headings(topLevel) }}
        urlTransform={urlTransform}
        disallowedElements={["img"]}
        unwrapDisallowed
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
