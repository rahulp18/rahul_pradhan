import Link from "next/link";
import { CompassIcon } from "lucide-react";

export default function NotFound() {
  return (
    <main className="relative grid min-h-screen place-items-center overflow-hidden bg-phase-bg px-6 text-center">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-96 bg-gradient-to-b from-phase-accent-soft to-transparent"
      />
      <div className="relative max-w-md space-y-5">
        <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-phase-accent-soft text-phase-accent">
          <CompassIcon className="size-7" aria-hidden />
        </span>
        <p className="text-sm font-semibold tracking-[0.18em] text-phase-accent uppercase">404</p>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">This page wandered off</h1>
        <p className="text-muted-foreground">The page you are looking for does not exist or has moved.</p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link
            href="/classic"
            className="inline-flex min-h-11 items-center rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            View the portfolio
          </Link>
          <Link
            href="/"
            className="inline-flex min-h-11 items-center rounded-full border px-5 text-sm font-medium outline-none hover:border-phase-accent focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            Go home
          </Link>
        </div>
      </div>
    </main>
  );
}
