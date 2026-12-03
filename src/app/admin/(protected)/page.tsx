import { Suspense } from "react";
import { requireAdminPage } from "@/server/auth/guards";

export default function AdminHomePage() {
  return (
    <main className="p-6">
      <Suspense fallback={<div className="h-16 animate-pulse rounded-md bg-muted" />}>
        <Welcome />
      </Suspense>
    </main>
  );
}

async function Welcome() {
  const session = await requireAdminPage();
  return (
    <>
      <h1 className="text-2xl font-semibold">
        Welcome back, {session.user.name ?? "admin"}
      </h1>
      <p className="mt-2 text-muted-foreground">
        Content management arrives in Phase 3.
      </p>
    </>
  );
}
