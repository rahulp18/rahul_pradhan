import Link from "next/link";
import { POSITIONING } from "@/lib/positioning";

/**
 * The opening words, rendered on the server and passed into the client chat as
 * a prop. The h1 and the standfirst are the only prose on this route, so they
 * are what a crawler and a link preview read, and they should be in the HTML
 * without waiting for a bundle.
 */
export function AssistantHero({ name, shortName }: { name: string; shortName: string }) {
  return (
    <div>
      <h1 className="display text-[clamp(2.25rem,4.6vw,4rem)]">Ask me about {shortName}’s work.</h1>
      <p className="mt-5 max-w-[48ch] text-lg text-pretty">
        {name} is {POSITIONING}. I’m an AI assistant that reads this portfolio and answers from it, and I’ll say so
        when something isn’t there.
      </p>
      <noscript>
        <p className="mt-6 rounded-lg bg-card p-4">
          The assistant needs JavaScript. Everything it can tell you is on the{" "}
          <Link href="/classic" className="text-link">
            full portfolio page
          </Link>
          .
        </p>
      </noscript>
    </div>
  );
}
