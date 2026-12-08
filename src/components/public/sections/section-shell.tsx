import type { ReactNode } from "react";
import Image from "next/image";
import { cn } from "cn";
import type { PublicSkill } from "@/db/public-types";
import { extraTechTags } from "@/db/dto";

/**
 * Shared section frame: anchor id, labelled heading, scroll offset for the
 * floating header.
 *
 * The header is a four-part instrument strip - a bracketed mono index, a
 * rule, the accent eyebrow, and a right-aligned data readout - above a
 * display-scale title. Numbering the sections is what turns a stack of
 * blocks into a document with a spine; putting a count on the right is what
 * makes that document read as a *specification* rather than a brochure.
 */
export function SectionShell({
  id,
  title,
  eyebrow,
  index,
  lead,
  meta,
  children,
  className,
}: {
  id: string;
  title: string;
  eyebrow?: string;
  /** Two-digit section number, e.g. "02". Rendered inside generated brackets. */
  index?: string;
  /** One-line standfirst under the title. */
  lead?: string;
  /** Right-aligned mono readout, e.g. "6 roles". Decorative - kept out of the a11y tree. */
  meta?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-heading`} className={cn("scroll-mt-28 py-16 sm:py-24", className)}>
      <div className="mx-auto w-full max-w-6xl px-5 sm:px-8">
        {/* The reveal sits on the header, not the section: a section wrapping
            its own animated items would translate the whole group twice, and
            the two eases fighting each other is what makes a page feel soft
            rather than crisp. */}
        <header className="reveal mb-10 sm:mb-14">
          <div className="flex items-center gap-3">
            {index ? <span className="index-tag">{index}</span> : null}
            <span aria-hidden className="h-px w-6 bg-border sm:w-10" />
            {eyebrow ? <p className="eyebrow text-phase-accent">{eyebrow}</p> : null}
            {meta ? (
              <>
                <span aria-hidden className="hidden h-px flex-1 bg-border/60 sm:block" />
                <span aria-hidden className="mono-data hidden text-xs text-muted-foreground/70 sm:inline">
                  {meta}
                </span>
              </>
            ) : null}
          </div>
          <h2 id={`${id}-heading`} className="display mt-5 max-w-3xl text-3xl text-balance sm:text-5xl">
            {title}
          </h2>
          {lead ? <p className="mt-4 max-w-2xl text-base text-pretty text-muted-foreground sm:text-lg">{lead}</p> : null}
          <hr className="rule mt-8" />
        </header>
        {children}
      </div>
    </section>
  );
}

/**
 * Corner registration marks for a panel. Purely decorative, and a sibling
 * rather than a pseudo-element because `.panel` and `.sheen` already own
 * ::before and ::after on every surface this appears on.
 */
export function CornerTicks({ className }: { className?: string }) {
  return <span aria-hidden className={cn("corner-ticks", className)} />;
}

/** One key / dotted-leader / value row of a spec sheet. */
export function SpecRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="spec-row">
      <dt className="eyebrow text-muted-foreground/80">{label}</dt>
      <dd aria-hidden className="spec-leader" />
      <dd className="mono-data min-w-0 truncate text-right text-xs text-foreground sm:text-sm">{children}</dd>
    </div>
  );
}

/**
 * Technology chips.
 *
 * Mono, because a tech stack is a list of identifiers, not prose - setting
 * `Next.js` and `PostgreSQL` in the body face makes them read as words in a
 * sentence instead of as named things.
 */
export function TechChips({
  skills,
  techStack,
  label,
  max,
}: {
  skills: PublicSkill[];
  techStack: string[];
  label: string;
  /** Cap on chips shown in total; the rest collapse into a "+n" chip. */
  max?: number;
}) {
  const extras = extraTechTags(techStack, skills);
  const total = skills.length + extras.length;
  if (total === 0) return null;

  const shownSkills = max ? skills.slice(0, max) : skills;
  const room = max ? Math.max(0, max - shownSkills.length) : extras.length;
  const shownExtras = extras.slice(0, room);
  const hidden = total - shownSkills.length - shownExtras.length;

  return (
    <ul aria-label={label} className="flex flex-wrap gap-1.5">
      {shownSkills.map((s) => (
        <li
          key={s.id}
          className="mono-data inline-flex items-center gap-1.5 rounded-md border border-phase-accent/30 bg-phase-accent-soft/60 px-2 py-1 text-[0.6875rem] text-phase-accent transition-colors hover:border-phase-accent/60"
        >
          {s.iconUrl ? (
            <Image
              src={s.iconUrl}
              alt=""
              width={12}
              height={12}
              sizes="12px"
              unoptimized
              className="size-3 shrink-0 object-contain"
            />
          ) : null}
          {s.name}
        </li>
      ))}
      {shownExtras.map((t) => (
        <li
          key={t}
          className="mono-data rounded-md border border-border/70 bg-card/70 px-2 py-1 text-[0.6875rem] text-muted-foreground transition-colors hover:border-phase-accent/40 hover:text-phase-accent"
        >
          {t}
        </li>
      ))}
      {hidden > 0 ? (
        <li className="mono-data rounded-md px-1.5 py-1 text-[0.6875rem] text-muted-foreground/70">
          <span aria-hidden>+{hidden}</span>
          <span className="sr-only">and {hidden} more</span>
        </li>
      ) : null}
    </ul>
  );
}

export function Monogram({ name, className }: { name: string; className?: string }) {
  const letters = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
  return (
    <span
      aria-hidden
      className={cn(
        "grid shrink-0 place-items-center rounded-xl bg-gradient-to-br from-phase-accent-soft to-card font-semibold tracking-tight text-phase-accent ring-1 ring-border/80 ring-inset",
        className,
      )}
    >
      {letters}
    </span>
  );
}

/**
 * Framed tile for a company / institution logo. Logos arrive as arbitrary
 * artwork, so the frame (not the image) carries the shape and the padding
 * keeps a square PNG from touching the edges.
 */
export function LogoTile({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "grid shrink-0 place-items-center overflow-hidden rounded-xl bg-gradient-to-br from-card to-phase-accent-soft/40 p-1.5 shadow-[var(--elev-1)] ring-1 ring-border/80 ring-inset",
        className,
      )}
    >
      {children}
    </span>
  );
}

/** Small accent-tinted label, e.g. "Remote", "Current". */
export function AccentBadge({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "mono-data inline-flex items-center gap-1.5 rounded-md border border-phase-accent/25 bg-phase-accent-soft/70 px-2 py-0.5 text-[0.6875rem] font-medium text-phase-accent",
        className,
      )}
    >
      {children}
    </span>
  );
}

export function ExternalLinkHint() {
  return <span className="sr-only"> (opens in new tab)</span>;
}
