import { Suspense, type ReactNode } from "react";
import type { Metadata } from "next";
import { signOut } from "@/auth";
import { requireAdminPage } from "@/server/auth/guards";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function ProtectedLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen">
      <Suspense fallback={<div className="h-14 border-b" />}>
        <GuardedShell>{children}</GuardedShell>
      </Suspense>
    </div>
  );
}

async function GuardedShell({ children }: { children: ReactNode }) {
  const session = await requireAdminPage();
  const { name, email, image } = session.user;

  return (
    <>
      <header className="flex h-14 items-center justify-between border-b px-6">
        <span className="font-semibold">Portfolio admin</span>
        <div className="flex items-center gap-3 text-sm">
          {image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={image} alt="" className="size-7 rounded-full" />
          ) : null}
          <span>{email ?? name}</span>
          <form
            action={async () => {
              "use server";
              await signOut({ redirectTo: "/admin/login" });
            }}
          >
            <Button type="submit" variant="outline" size="sm">
              Sign out
            </Button>
          </form>
        </div>
      </header>
      {children}
    </>
  );
}
