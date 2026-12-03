import { Suspense } from "react";
import { PageHeader } from "@/components/admin/page-header";
import { AddButton, EntityList, ListSkeleton } from "@/components/admin/entity-list";
import { listProjects } from "@/server/admin/queries";
import { deleteProject, reorderProject } from "@/server/actions/project";
import { Badge } from "@/components/ui/badge";

export default function ProjectListPage() {
  return (
    <>
      <PageHeader
        title="Projects"
        description="Portfolio projects. Drag to reorder."
        action={<AddButton href="/admin/projects/new" label="Add project" />}
      />
      <Suspense fallback={<ListSkeleton />}>
        <List />
      </Suspense>
    </>
  );
}

async function List() {
  const items = await listProjects();
  return (
    <EntityList
      basePath="/admin/projects"
      noun="project"
      reorder={reorderProject}
      remove={deleteProject}
      rows={items.map((r) => ({
        id: r.id,
        name: r.title,
        primary: <span className="flex items-center gap-2">{r.title}{r.featured ? <Badge variant="secondary">Featured</Badge> : null}</span>,
        secondary: `/${r.slug}`,
      }))}
    />
  );
}
