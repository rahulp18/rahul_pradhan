import type { CSSProperties } from "react";
import Link from "next/link";
import { ArrowRightIcon, MapPinIcon } from "lucide-react";
import type { HeroStat } from "@/lib/portfolio-stats";

/**
 * The opening screen, rendered on the server.
 *
 * It is passed into the client chat as a prop rather than built inside it, for
 * two reasons. The h1 and the standfirst are the only prose on this route, so
 * they are what a crawler and a link preview read, and they should exist in
 * the HTML without waiting for a bundle. And they are pure portfolio data -
 * name, headline, counts - with no reason to be re-rendered by a component
 * that re-renders on every token of a stream.
 *
 * The entrance is `data-enter`, the site's first-paint animation, and not the
 * `.reveal` scroll animation it resembles. A scroll reveal is hidden until an
 * IntersectionObserver that runs once on mount marks it revealed, so anything
 * that mounts *later* - this hero, every time "New chat" brings it back -
 * would stay hidden forever. An animation re-runs on every mount by
 * definition, which is exactly the behaviour this needs.
 */
export function AssistantHero({
  name,
  headline,
  location,
  availableForWork,
  stats,
}: {
  name: string;
  headline: string;
  location: string | null;
  availableForWork: boolean;
  stats: HeroStat[];
}) {
  return (
    <div>
      <div
        data-enter
        style={{ "--enter-i": 0 } as CSSProperties}
        className="hud mono-data w-fit max-w-full rounded-2xl text-[0.625rem] sm:rounded-full tracking-wide text-muted-foreground uppercase">
        <span className="inline-flex items-center gap-2 text-phase-accent">
          <span className="status-dot" aria-hidden />
          {availableForWork ? "Available for work" : "Currently engaged"}
        </span>
        {location ? (
          <>
            <span aria-hidden className="hidden h-3 w-px bg-border sm:block" />
            <span className="inline-flex items-center gap-1.5">
              <MapPinIcon className="size-3" aria-hidden />
              {location}
            </span>
          </>
        ) : null}
      </div>

      <h1
        data-enter
        style={{ "--enter-i": 1 } as CSSProperties}
        className="display mt-5 text-[clamp(1.75rem,7.5vw,3rem)] leading-[1.1] text-balance sm:mt-6"
      >
        Ask anything about <span className="text-gradient">{name}</span>.
      </h1>

      <p
        data-enter
        style={{ "--enter-i": 2 } as CSSProperties}
        className="mt-4 max-w-xl text-base text-pretty text-muted-foreground sm:text-lg"
      >
        {headline}. This assistant reads the portfolio and answers with the real thing -
        project cards, the work timeline, the skill matrix, the contact details. It will say
        so when something is not there.
      </p>

      {stats.length > 0 ? (
        <dl
          data-enter
          style={{ "--enter-i": 3 } as CSSProperties}
          className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 sm:mt-7 sm:flex sm:flex-wrap sm:gap-x-7"
        >
          {stats.map((stat) => (
            <div key={stat.label} className="flex flex-col gap-0.5">
              <dt className="eyebrow text-muted-foreground/70">{stat.label}</dt>
              <dd className="mono-data text-xl font-medium text-foreground">{stat.value}</dd>
            </div>
          ))}
        </dl>
      ) : null}

      <noscript>
        <p className="mt-6 rounded-xl border border-border bg-card/70 p-4 text-sm text-muted-foreground">
          The assistant needs JavaScript. Everything it can tell you is written out on the{" "}
          <Link href="/classic" className="font-medium text-phase-accent underline underline-offset-4">
            full portfolio page
          </Link>
          .
        </p>
      </noscript>

      <Link
        href="/classic"
        data-enter
        style={{ "--enter-i": 4 } as CSSProperties}
        className="mono-data mt-7 inline-flex items-center gap-1.5 rounded-sm text-[0.625rem] tracking-wide text-muted-foreground uppercase transition-colors hover:text-phase-accent focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
      >
        Or read it yourself
        <ArrowRightIcon className="size-3" aria-hidden />
      </Link>
    </div>
  );
}
