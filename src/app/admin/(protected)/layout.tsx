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
    <div className="min-h-screen">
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
      <header className="flex h-14 items-center justify-between border-b px-4 md:px-6">
        <div className="flex items-center gap-3">
          <AdminMobileNav />
          <span className="font-semibold">Portfolio admin</span>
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
        <main className="min-w-0 flex-1 p-4 md:p-6">{children}</main>
      </div>
    </>
  );
}
