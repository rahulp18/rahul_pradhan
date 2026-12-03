import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { signIn } from "@/auth";
import { env } from "@/lib/env";
import { getAdminSession } from "@/server/auth/guards";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Admin login",
  robots: { index: false, follow: false },
};

type SearchParams = Promise<{ error?: string | string[] }>;

export default function LoginPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div className="w-full max-w-sm space-y-6">
        <h1 className="text-2xl font-semibold">Admin sign in</h1>
        <Suspense fallback={<div className="h-24 animate-pulse rounded-md bg-muted" />}>
          <LoginForm searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

async function LoginForm({ searchParams }: { searchParams: SearchParams }) {
  if (await getAdminSession()) redirect("/admin");

  const { error } = await searchParams;
  const message = error
    ? error === "AccessDenied"
      ? "This account is not authorized."
      : "Sign-in failed. Please try again."
    : null;

  return (
    <div className="space-y-3">
      {message ? (
        <p role="alert" className="text-sm text-destructive">
          {message}
        </p>
      ) : null}
      {env.hasGithub ? (
        <form
          action={async () => {
            "use server";
            await signIn("github", { redirectTo: "/admin" });
          }}
        >
          <Button type="submit" className="w-full">
            Continue with GitHub
          </Button>
        </form>
      ) : null}
      {env.hasGoogle ? (
        <form
          action={async () => {
            "use server";
            await signIn("google", { redirectTo: "/admin" });
          }}
        >
          <Button type="submit" variant="outline" className="w-full">
            Continue with Google
          </Button>
        </form>
      ) : null}
    </div>
  );
}
