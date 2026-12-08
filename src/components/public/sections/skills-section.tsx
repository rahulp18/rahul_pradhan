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

type Area = {
  category: SkillCategory;
  label: string;
  core: PublicSkill[];
  working: PublicSkill[];
};

/**
 * Capability matrix.
 *
 * The question this section has to answer in one glance is "which areas,
 * and what in each" - so area is the only organising principle, and depth
 * is expressed *inside* an area rather than as a competing section. An
 * earlier pass split it into a flat "Core" grid above a per-area list
 * below, which answered "how deep" first and buried "where".
 *
 * Within an area, `skill.level` sorts into two visual tiers: filled accent
 * chips for what the owner is hired for, quiet outlined chips for what they
 * can work in. No 1-5 grade is published - a self-assigned score invites an
 * argument the page cannot win, while the two-tier split gives a reader the
 * one distinction that actually helps them.
 *
 * Fill alone never carries the meaning: each list is labelled, so a screen
 * reader hears "Core in Frontend" and "Working knowledge in Frontend".
 */
export function SkillsSection({ groups }: { groups: PublicSkillGroup[] }) {
  const areas: Area[] = [];
  for (const g of groups) {
    if (g.skills.length === 0) continue;
    const core = g.skills.filter((s) => s.level >= CORE_LEVEL);
    const working = g.skills.filter((s) => s.level < CORE_LEVEL);
    areas.push({ category: g.category, label: g.label, core, working });
  }
  if (areas.length === 0) return null;

  // Deepest areas first: a reader should meet the strongest ground before
  // the supporting ground. Array.prototype.sort is stable, so areas that
  // tie keep the order the owner set in the admin.
  areas.sort((a, b) => b.core.length - a.core.length || b.working.length - a.working.length);

  const coreCount = areas.reduce((n, a) => n + a.core.length, 0);
  const total = areas.reduce((n, a) => n + a.core.length + a.working.length, 0);

  return (
    <SectionShell
      id="skills"
      index="03"
      eyebrow="Capabilities"
      title="Skills"
      lead="Grouped by area, deepest first - what I am hired for in each, and what I can work in."
      meta={coreCount > 0 ? `${coreCount} core · ${total} total` : `${total} tracked`}
    >
      <div className="stagger grid items-start gap-5 lg:grid-cols-2">
        {areas.map((a) => {
          const Icon = CATEGORY_ICONS[a.category] ?? ShapesIcon;
          const count = a.core.length + a.working.length;
          // An area with no core would look empty if its skills were set as
          // running text, so there they stay chips - just the quiet kind.
          const chips = a.core.length > 0 ? a.core : a.working;
          const runOn = a.core.length > 0 ? a.working : [];
          const accented = a.core.length > 0;
          return (
            <section key={a.category} aria-label={a.label} className="panel lift reveal-item p-5 sm:p-6">
              <header className="flex items-center gap-3 border-b border-border/70 pb-4">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-phase-accent-soft text-phase-accent ring-1 ring-phase-accent/15 ring-inset">
                  <Icon className="size-4.5" aria-hidden />
                </span>
                <h3 className="min-w-0 truncate text-sm font-semibold tracking-tight">{a.label}</h3>
                <span aria-hidden className="mono-data ml-auto shrink-0 text-xs text-muted-foreground/60">
                  {String(count).padStart(2, "0")}
                </span>
              </header>

              <ul
                aria-label={accented ? `Core expertise in ${a.label}` : `Skills in ${a.label}`}
                className="mt-4 flex flex-wrap gap-2"
              >
                {chips.map((sk) => (
                  <li
                    key={sk.id}
                    className={
                      accented
                        ? "mono-data rounded-lg bg-phase-accent px-3 py-1.5 text-xs font-medium text-phase-accent-foreground shadow-[var(--elev-1)]"
                        : "mono-data rounded-lg border border-border/80 bg-card/70 px-3 py-1.5 text-xs text-muted-foreground"
                    }
                  >
                    {sk.name}
                  </li>
                ))}
              </ul>

              {runOn.length > 0 ? (
                <div className="mt-5">
                  <div className="flex items-center gap-2.5">
                    <span className="eyebrow text-muted-foreground/60">Also</span>
                    <span aria-hidden className="h-px flex-1 bg-border/60" />
                  </div>
                  {/* Running text, not more chips: a different *form* reads as a
                      different tier at a glance, where a second row of pills
                      just reads as more of the same. */}
                  <ul aria-label={`Working knowledge in ${a.label}`} className="mt-2.5 text-xs text-muted-foreground">
                    {runOn.map((sk, i) => (
                      <li key={sk.id} className="mono-data inline">
                        {i > 0 ? (
                          <span aria-hidden className="mx-1.5 text-border">
                            ·
                          </span>
                        ) : null}
                        {sk.name}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </section>
          );
        })}
      </div>
    </SectionShell>
  );
}
