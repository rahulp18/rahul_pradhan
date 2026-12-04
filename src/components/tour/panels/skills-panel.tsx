import type { PublicSkillGroup } from "@/db/public-types";
import { ClassicLink, PanelStack, SubHeading } from "./panel-parts";

export function SkillsPanel({ groups }: { groups: PublicSkillGroup[] }) {
  return (
    <PanelStack>
      {groups
        .filter((g) => g.skills.length > 0)
        .map((g) => (
          <div key={g.category}>
            <SubHeading>{g.label}</SubHeading>
            <ul className="flex flex-wrap gap-2">
              {g.skills.map((s) => (
                <li
                  key={s.id}
                  className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1.5 text-sm"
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
      <ClassicLink section="skills" />
    </PanelStack>
  );
}
