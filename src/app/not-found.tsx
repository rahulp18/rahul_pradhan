import Link from "next/link";

export default function NotFound() {
  return (
    <main data-scope="public" className="grid min-h-screen place-items-center bg-phase-bg px-6">
      <div className="max-w-2xl">
        <h1 className="display text-5xl sm:text-7xl">There’s nothing at this address.</h1>
        <p className="mt-5 max-w-[48ch] text-lg text-muted-foreground">
          The page may have moved, or the link may have a typo.
        </p>
        <Link href="/classic" className="action action-solid mt-8">
          Go to the portfolio
        </Link>
      </div>
    </main>
  );
}
