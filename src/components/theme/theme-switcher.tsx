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

const TRIGGER_CLASS =
  "inline-flex h-9 w-32 items-center gap-2 rounded-full border border-border bg-background/70 px-3 text-sm font-medium shadow-xs backdrop-blur";

/** Compact theme control: Auto, Light, Dark, or pin a time of day. */
export function ThemeSwitcher({ className }: { className?: string }) {
  const isClient = useIsClient();
  const { preference, phase, setPreference } = usePortfolioTheme();

  if (!isClient) {
    // Same-size placeholder for SSR + hydration: no layout shift.
    return (
      <span
        aria-hidden
        className={cn(TRIGGER_CLASS, "animate-pulse text-transparent", className)}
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
          "cursor-pointer outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-phase-accent/50 data-popup-open:bg-muted",
          className,
        )}
      >
        <Icon className="size-4 text-phase-accent" aria-hidden />
        <span className="flex-1 truncate text-left">{PHASE_LABELS[phase].label}</span>
        {isAuto ? (
          <span className="rounded-full bg-phase-accent-soft px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-phase-accent">
            Auto
          </span>
        ) : null}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={8} className="w-48">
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
              <Option key={p} value={p} icon={PHASE_ICONS[p]} label={PHASE_LABELS[p].label} />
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
}: {
  value: ThemePreference;
  icon: LucideIcon;
  label: string;
}) {
  return (
    <DropdownMenuRadioItem value={value}>
      <Icon aria-hidden />
      {label}
    </DropdownMenuRadioItem>
  );
}
