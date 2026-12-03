import { Suspense } from "react";
import Link from "next/link";
import { CheckCircle2Icon, CircleIcon } from "lucide-react";
import { PageHeader } from "@/components/admin/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { RefreshCacheButton } from "@/components/admin/refresh-cache-button";
import { getAdminDashboard } from "@/server/admin/queries";

export default function AdminHomePage() {
  return (
    <>
      <PageHeader title="Dashboard" description="Overview of your portfolio content." />
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <Dashboard />
      </Suspense>
    </>
  );
}

async function Dashboard() {
  const { counts, completeness, isPlaceholder } = await getAdminDashboard();
  const cards = [
    { href: "/admin/experience", label: "Experience", n: counts.experience },
    { href: "/admin/education", label: "Education", n: counts.education },
    { href: "/admin/projects", label: "Projects", n: counts.projects },
    { href: "/admin/skills", label: "Skills", n: counts.skills },
    { href: "/admin/certifications", label: "Certifications", n: counts.certifications },
    { href: "/admin/achievements", label: "Achievements", n: counts.achievements },
    { href: "/admin/guide", label: "Guide stations", n: counts.guide },
  ];

  return (
    <div className="flex flex-col gap-6">
      {isPlaceholder ? (
        <div role="status" className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-4 text-sm">
          Your profile still contains seeded placeholder content.{" "}
          <Link href="/admin/profile" className="font-medium underline">
            Update your profile
          </Link>
          .
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => (
          <Link
            key={c.href}
            href={c.href}
            className="rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <Card className="transition-colors hover:bg-muted/50">
              <CardHeader>
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {c.label}
                </CardTitle>
              </CardHeader>
              <CardContent className="text-3xl font-semibold">{c.n}</CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Public site cache</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
          <p className="max-w-prose">
            Edits made here refresh the public site automatically. Use this after
            changing data outside the app (db:seed or db:studio).
          </p>
          <RefreshCacheButton />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Profile completeness</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="grid gap-2 text-sm sm:grid-cols-2">
            {completeness.map((i) => (
              <li key={i.label} className="flex items-center gap-2">
                {i.done ? (
                  <CheckCircle2Icon className="size-4 text-green-600" aria-label="Done" />
                ) : (
                  <CircleIcon className="size-4 text-muted-foreground" aria-label="Missing" />
                )}
                <span className={i.done ? "" : "text-muted-foreground"}>{i.label}</span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
