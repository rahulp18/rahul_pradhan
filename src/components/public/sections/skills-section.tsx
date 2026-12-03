import type { PublicSkillGroup } from "@/db/public-types";
import { SectionShell } from "./section-shell";

export function SkillsSection({ groups }: { groups: PublicSkillGroup[] }) {
  const visible = groups.filter((g) => g.skills.length > 0);
  if (visible.length === 0) return null;
  return (
    <SectionShell id="skills" eyebrow="Toolbox" title="Skills">
      <div className="grid gap-6 sm:grid-cols-2">
        {visible.map((g) => (
          <div key={g.category} className="rounded-2xl border bg-card p-5 shadow-xs">
            <h3 className="mb-4 text-sm font-semibold tracking-tight">{g.label}</h3>
            <ul className="flex flex-wrap gap-2">
              {g.skills.map((s) => (
                <li
                  key={s.id}
                  className="inline-flex items-center gap-2 rounded-full border bg-background px-3 py-1.5 text-sm"
                >
                  <span>{s.name}</span>
                  <span aria-hidden className="flex gap-0.5">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <span
                        key={n}
                        className={`h-1.5 w-1.5 rounded-full ${n <= s.level ? "bg-phase-accent" : "bg-border"}`}
                      />
                    ))}
                  </span>
                  <span className="sr-only">Proficiency {s.level} of 5</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </SectionShell>
  );
}
