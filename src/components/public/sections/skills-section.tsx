import {
  BracesIcon,
  CloudIcon,
  DatabaseIcon,
  LayoutDashboardIcon,
  ServerIcon,
  SettingsIcon,
  ShapesIcon,
  WrenchIcon,
  type LucideIcon,
} from "lucide-react";
import type { SkillCategory } from "@/db/schema";
import type { PublicSkill, PublicSkillGroup } from "@/db/public-types";
import { SectionShell } from "./section-shell";

const CATEGORY_ICONS: Record<SkillCategory, LucideIcon> = {
  language: BracesIcon,
  frontend: LayoutDashboardIcon,
  backend: ServerIcon,
  database: DatabaseIcon,
  devops: SettingsIcon,
  cloud: CloudIcon,
  tools: WrenchIcon,
  other: ShapesIcon,
};

/** At and above this level a skill is something you would be hired for. */
const CORE_LEVEL = 4;

type Group = { category: SkillCategory; label: string; skills: PublicSkill[] };

/**
 * Skills, as a claim rather than a self-assessment.
 *
 * This section used to render a 1-5 proficiency meter for every skill. That
 * is a junior convention however well it is drawn: nobody senior publishes
 * "React: Advanced, 4/5", because the grade invites an argument the page
 * cannot win and implies the reader needs help ranking a stack.
 *
 * The `level` field still does all the work - it just promotes instead of
 * scoring. Level 4-5 surfaces as Core, the stuff worth leading with; the
 * rest becomes a quiet "also works in" line. The owner tunes what appears
 * up top by editing levels in the admin exactly as before, and a reader
 * gets the one distinction that actually helps them: depth versus breadth.
 */
export function SkillsSection({ groups }: { groups: PublicSkillGroup[] }) {
  const populated = groups.filter((g) => g.skills.length > 0);
  if (populated.length === 0) return null;

  const core: { skill: PublicSkill; label: string }[] = [];
  const supporting: Group[] = [];

  for (const g of populated) {
    const rest: PublicSkill[] = [];
    for (const s of g.skills) {
      if (s.level >= CORE_LEVEL) core.push({ skill: s, label: g.label });
      else rest.push(s);
    }
    if (rest.length > 0) supporting.push({ category: g.category, label: g.label, skills: rest });
  }

  const total = populated.reduce((n, g) => n + g.skills.length, 0);

  return (
    <SectionShell
      id="skills"
      index="03"
      eyebrow="Capabilities"
      title="Skills"
      lead={
        core.length > 0
          ? "What I go deep on, and what I can hold my own in."
          : "What I reach for, grouped by where it sits in the stack."
      }
      meta={core.length > 0 ? `${core.length} core · ${total} total` : `${total} tracked`}
    >
      {core.length > 0 ? (
        <div className="mb-14">
          <div className="mb-6 flex items-baseline gap-3">
            <h3 className="eyebrow text-phase-accent">Core</h3>
            <span aria-hidden className="h-px flex-1 bg-border/70" />
          </div>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {core.map(({ skill, label }) => {
              const Icon = CATEGORY_ICONS[skill.category] ?? ShapesIcon;
              return (
                <li
                  key={skill.id}
                  className="panel lift reveal-item flex items-center gap-3.5 p-4 sm:gap-4 sm:p-5"
                >
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-phase-accent-soft text-phase-accent ring-1 ring-phase-accent/15 ring-inset">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate font-medium tracking-tight">{skill.name}</span>
                    <span className="mono-data mt-0.5 block truncate text-[0.625rem] tracking-[0.16em] text-muted-foreground/80 uppercase">
                      {label}
                    </span>
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}

      {supporting.length > 0 ? (
        <div>
          <div className="mb-6 flex items-baseline gap-3">
            <h3 className="eyebrow text-muted-foreground/80">{core.length > 0 ? "Also works in" : "By area"}</h3>
            <span aria-hidden className="h-px flex-1 bg-border/70" />
          </div>
          <dl className="space-y-5">
            {supporting.map((g) => {
              const Icon = CATEGORY_ICONS[g.category] ?? ShapesIcon;
              return (
                <div
                  key={g.category}
                  className="reveal-item grid gap-x-6 gap-y-2.5 border-b border-border/60 pb-5 last:border-0 last:pb-0 sm:grid-cols-[minmax(0,10rem)_minmax(0,1fr)]"
                >
                  <dt className="flex items-center gap-2.5 text-sm font-medium text-muted-foreground">
                    <Icon className="size-4 shrink-0 text-phase-accent/70" aria-hidden />
                    {g.label}
                  </dt>
                  <dd className="min-w-0">
                    <ul className="flex flex-wrap gap-1.5">
                      {g.skills.map((s) => (
                        <li
                          key={s.id}
                          className="mono-data rounded-md border border-border/70 bg-card/70 px-2 py-1 text-[0.6875rem] text-muted-foreground transition-colors hover:border-phase-accent/40 hover:text-phase-accent"
                        >
                          {s.name}
                        </li>
                      ))}
                    </ul>
                  </dd>
                </div>
              );
            })}
          </dl>
        </div>
      ) : null}
    </SectionShell>
  );
}
