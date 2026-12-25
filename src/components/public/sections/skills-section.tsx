import type { PublicSkill, PublicSkillGroup } from "@/db/public-types";
import { SectionShell } from "./section-shell";

/** At and above this level a skill is one of the owner's strongest. */
const CORE_LEVEL = 4;

type Area = { label: string; core: PublicSkill[]; working: PublicSkill[] };

/**
 * Skills, by area.
 *
 * A reader has to see which area a skill belongs to before anything else, so
 * area is the only thing the rows are organised by. Depth is the size of the
 * type: large for what the owner knows best, small for what they also work
 * with. No 1-5 grade is published, because a self-assigned score invites an
 * argument the page cannot win.
 *
 * Size alone never carries the meaning: each list is labelled, so a screen
 * reader hears "Strongest in Frontend" and "Also works with, in Frontend".
 */
export function SkillsSection({ groups }: { groups: PublicSkillGroup[] }) {
  const areas: Area[] = groups
    .filter((g) => g.skills.length > 0)
    .map((g) => ({
      label: g.label,
      core: g.skills.filter((s) => s.level >= CORE_LEVEL),
      working: g.skills.filter((s) => s.level < CORE_LEVEL),
    }))
    // Deepest first. The sort is stable, so ties keep the owner's own order.
    .sort((a, b) => b.core.length - a.core.length || b.working.length - a.working.length);
  if (areas.length === 0) return null;

  return (
    <SectionShell
      id="skills"
      title="Skills"
      lead="The large names are what I know best. The small ones I also work with."
    >
      <div className="border-t-2 border-foreground">
        {areas.map((area) => (
          <section
            key={area.label}
            aria-label={area.label}
            className="grid gap-x-10 gap-y-2 border-b py-6 md:grid-cols-12 md:items-baseline"
          >
            <h3 className="text-[1.0625rem] font-semibold text-muted-foreground md:col-span-3">{area.label}</h3>
            <div className="md:col-span-9">
              {area.core.length > 0 ? (
                <ul
                  aria-label={`Strongest in ${area.label}`}
                  className="wide flex flex-wrap gap-x-[0.8em] gap-y-1 text-[clamp(1.5rem,3.1vw,2.75rem)] leading-tight"
                >
                  {area.core.map((s) => (
                    <li key={s.id}>{s.name}</li>
                  ))}
                </ul>
              ) : null}
              {area.working.length > 0 ? (
                <ul
                  aria-label={`Also works with, in ${area.label}`}
                  className="mt-1.5 flex flex-wrap gap-x-5 gap-y-1 text-[1.0625rem]"
                >
                  {area.working.map((s) => (
                    <li key={s.id}>{s.name}</li>
                  ))}
                </ul>
              ) : null}
            </div>
          </section>
        ))}
      </div>
    </SectionShell>
  );
}
