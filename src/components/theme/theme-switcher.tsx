"use client";

import {
  CloudSunIcon,
  ClockIcon,
  MoonIcon,
  SunIcon,
  SunriseIcon,
  SunsetIcon,
  type LucideIcon,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  PHASES,
  PHASE_LABELS,
  isThemePreference,
  type Phase,
  type ThemePreference,
} from "@/theme/phases";
import { useIsClient, usePortfolioTheme } from "@/theme/theme-provider";
import { cn } from "cn";

const PHASE_ICONS: Record<Phase, LucideIcon> = {
  dawn: SunriseIcon,
  morning: SunIcon,
  afternoon: CloudSunIcon,
  evening: SunsetIcon,
  night: MoonIcon,
};

/**
 * Canvas and two accents of each phase, in its base mode, for the menu. These
 * repeat values from `globals.css` because a menu has to show five palettes at
 * once and the page can only wear one. Change them together.
 */
const PHASE_SWATCH: Record<Phase, readonly [string, string, string]> = {
  dawn: ["oklch(0.915 0.045 18)", "oklch(0.5 0.2 18)", "oklch(0.42 0.078 205)"],
  morning: ["oklch(0.945 0.075 98)", "oklch(0.44 0.21 265)", "oklch(0.52 0.165 35)"],
  afternoon: ["oklch(0.918 0.045 225)", "oklch(0.53 0.19 33)", "oklch(0.42 0.095 155)"],
  evening: ["oklch(0.25 0.08 345)", "oklch(0.81 0.14 62)", "oklch(0.82 0.09 315)"],
  night: ["oklch(0.215 0.04 175)", "oklch(0.87 0.13 92)", "oklch(0.81 0.09 215)"],
};

const TRIGGER_CLASS = "inline-flex h-9 items-center gap-2 rounded-md px-2 text-sm font-semibold sm:w-28 sm:justify-end";
/** `compact`: icon only below `sm`. The trigger's `aria-label` already states the phase. */
const TRIGGER_COMPACT = "w-9 justify-center";

/** Theme control: follow the clock, force light or dark, or pin a time of day. */
export function ThemeSwitcher({ className, compact = false }: { className?: string; compact?: boolean }) {
  const isClient = useIsClient();
  const { preference, phase, setPreference } = usePortfolioTheme();

  if (!isClient) {
    // Same-size placeholder for SSR + hydration: no layout shift.
    return (
      <span
        aria-hidden
        className={cn(TRIGGER_CLASS, compact && TRIGGER_COMPACT, "animate-pulse text-transparent", className)}
      >
        Theme
      </span>
    );
  }

  const Icon = PHASE_ICONS[phase];
  const isAuto = preference === "auto";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`Theme: ${isAuto ? "Auto" : preferenceLabel(preference)}, currently ${PHASE_LABELS[phase].label}. Change theme`}
        className={cn(
          TRIGGER_CLASS,
          compact && TRIGGER_COMPACT,
          "cursor-pointer transition-colors hover:bg-muted data-popup-open:bg-muted",
          className,
        )}
      >
        <Icon className="size-4.5 shrink-0" aria-hidden />
        <span className="hidden truncate sm:inline">
          {PHASE_LABELS[phase].label}
        </span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={8} className="w-56">
        <DropdownMenuRadioGroup
          value={preference}
          onValueChange={(value) => {
            if (isThemePreference(value)) setPreference(value);
          }}
        >
          <DropdownMenuGroup>
            <DropdownMenuLabel>Appearance</DropdownMenuLabel>
            <Option value="auto" icon={ClockIcon} label="Auto (time of day)" />
            <Option value="light" icon={SunIcon} label="Light" />
            <Option value="dark" icon={MoonIcon} label="Dark" />
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuLabel>Time of day</DropdownMenuLabel>
            {PHASES.map((p) => (
              <Option key={p} value={p} icon={PHASE_ICONS[p]} label={PHASE_LABELS[p].label} swatch={PHASE_SWATCH[p]} />
            ))}
          </DropdownMenuGroup>
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function preferenceLabel(pref: ThemePreference): string {
  if (pref === "light") return "Light";
  if (pref === "dark") return "Dark";
  if (pref === "auto") return "Auto";
  return PHASE_LABELS[pref].label;
}

function Option({
  value,
  icon: Icon,
  label,
  swatch,
}: {
  value: ThemePreference;
  icon: LucideIcon;
  label: string;
  swatch?: readonly [string, string, string];
}) {
  return (
    <DropdownMenuRadioItem value={value}>
      <Icon aria-hidden />
      {label}
      {swatch ? (
        <span
          aria-hidden
          className="mr-5 ml-auto flex items-center gap-1 rounded-[4px] border border-foreground/25 px-1.5 py-1"
          style={{ backgroundColor: swatch[0] }}
        >
          <span className="h-2 w-3 rounded-[2px]" style={{ backgroundColor: swatch[1] }} />
          <span className="h-2 w-3 rounded-full" style={{ backgroundColor: swatch[2] }} />
        </span>
      ) : null}
    </DropdownMenuRadioItem>
  );
}
