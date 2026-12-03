import { Suspense, type ReactNode } from "react";
import type { Metadata } from "next";
import { signOut } from "@/auth";
import { requireAdminPage } from "@/server/auth/guards";
import { Button } from "@/components/ui/button";
import { Toaster } from "@/components/ui/sonner";
import { AdminMobileNav, AdminSidebar } from "@/components/admin/admin-nav";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function ProtectedLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen" data-scope="admin">
      <Suspense fallback={<div className="h-14 border-b" />}>
        <GuardedShell>{children}</GuardedShell>
      </Suspense>
      <Toaster />
    </div>
  );
}

async function GuardedShell({ children }: { children: ReactNode }) {
  const session = await requireAdminPage();
  const { name, email, image } = session.user;

  return (
    <>
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b bg-background/80 px-4 backdrop-blur md:px-6">
        <div className="flex items-center gap-3">
          <AdminMobileNav />
          <span className="flex items-center gap-2 font-semibold tracking-tight"><span className="grid size-7 place-items-center rounded-lg bg-primary text-xs font-bold text-primary-foreground" aria-hidden>P</span>Portfolio admin</span>
        </div>
        <div className="flex items-center gap-3 text-sm">
          {image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={image} alt="" className="size-7 rounded-full" />
          ) : null}
          <span className="hidden sm:inline">{email ?? name}</span>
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
      <div className="flex">
        <AdminSidebar />
        <main className="min-w-0 flex-1 bg-muted/30 p-4 md:p-8">{children}</main>
      </div>
    </>
  );
}
