import type { CSSProperties } from "react";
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
import type { PublicSkillGroup } from "@/db/public-types";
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

/** A number out of five means nothing on its own; the word does the work. */
const LEVEL_LABELS = ["", "Learning", "Familiar", "Proficient", "Advanced", "Expert"] as const;

/**
 * Skills.
 *
 * Five dots made every skill look identical at a glance. A labelled meter
 * ranks them: the word carries the meaning for screen readers and the bar
 * gives sighted readers the same ordering without counting pips.
 */
export function SkillsSection({ groups }: { groups: PublicSkillGroup[] }) {
  const visible = groups.filter((g) => g.skills.length > 0);
  if (visible.length === 0) return null;

  return (
    <SectionShell
      id="skills"
      index="04"
      eyebrow="Toolbox"
      title="Skills"
      lead="What I reach for, grouped by where it sits in the stack."
    >
      <div className="grid gap-5 sm:grid-cols-2">
        {visible.map((g) => {
          const Icon = CATEGORY_ICONS[g.category] ?? ShapesIcon;
          return (
            <section key={g.category} aria-label={g.label} className="panel lift reveal-item p-5 sm:p-6">
              <header className="flex items-center gap-3 border-b border-border/70 pb-4">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-phase-accent-soft text-phase-accent ring-1 ring-phase-accent/15 ring-inset">
                  <Icon className="size-4.5" aria-hidden />
                </span>
                <h3 className="text-sm font-semibold tracking-tight">{g.label}</h3>
                <span className="eyebrow ml-auto text-muted-foreground/70">{g.skills.length}</span>
              </header>

              <ul className="mt-5 space-y-4">
                {g.skills.map((s) => {
                  const level = Math.min(Math.max(s.level, 1), 5);
                  return (
                    <li key={s.id}>
                      <div className="flex items-baseline justify-between gap-3">
                        <span className="truncate text-sm font-medium">{s.name}</span>
                        <span className="eyebrow shrink-0 text-muted-foreground">{LEVEL_LABELS[level]}</span>
                      </div>
                      <div
                        className="meter mt-2"
                        style={{ "--fill": `${level * 20}%` } as CSSProperties}
                        role="img"
                        aria-label={`${s.name}: ${LEVEL_LABELS[level]}, ${level} out of 5`}
                      >
                        <i />
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
    </SectionShell>
  );
}
