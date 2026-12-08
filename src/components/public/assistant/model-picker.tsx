"use client";

import { BrainIcon, ChevronDownIcon, ScaleIcon, ZapIcon, type LucideIcon } from "lucide-react";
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
  isAssistantModelId,
  type AssistantModel,
  type AssistantModelId,
} from "@/lib/assistant-models";
import { cn } from "cn";

/**
 * Which model answers.
 *
 * Every id in the list is a free OpenRouter endpoint, and the picker exists
 * because free endpoints share capacity: when one is busy the fix is to pick
 * another, so the control that fixes it has to be within reach of the error
 * that reports it. The orchestrator can therefore open this menu itself after
 * a busy-model failure - hence the optional controlled `open`.
 *
 * Whatever is chosen here is re-validated against the same allowlist on the
 * server. A tampered value is a 400, never a bill.
 */

const TIERS = [
  { key: "fast", label: "Fast", icon: ZapIcon, hint: "Answers in a second or two" },
  { key: "balanced", label: "Balanced", icon: ScaleIcon, hint: "More careful, still quick" },
  { key: "deep", label: "Deep reasoning", icon: BrainIcon, hint: "Slowest, and the busiest" },
] as const satisfies readonly { key: AssistantModel["tier"]; label: string; icon: LucideIcon; hint: string }[];

export function ModelPicker({
  models,
  value,
  onChange,
  disabled = false,
  open,
  onOpenChange,
  className,
}: {
  models: readonly AssistantModel[];
  value: AssistantModelId;
  onChange: (id: AssistantModelId) => void;
  disabled?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
}) {
  const current = models.find((model) => model.id === value) ?? models[0];
  if (!current) return null;

  const CurrentIcon = TIERS.find((tier) => tier.key === current.tier)?.icon ?? ZapIcon;

  return (
    <DropdownMenu open={open} onOpenChange={onOpenChange}>
      <DropdownMenuTrigger
        disabled={disabled}
        aria-label={`Model: ${current.label}. Choose a different model`}
        className={cn(
          "mono-data inline-flex h-8 max-w-[11rem] items-center gap-1.5 rounded-full border border-border/70 bg-card/60 px-2.5 text-[0.625rem] tracking-wide text-muted-foreground uppercase outline-none transition-colors hover:border-phase-accent/40 hover:text-phase-accent focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50 data-popup-open:border-phase-accent/40 data-popup-open:text-phase-accent",
          className,
        )}
      >
        <CurrentIcon className="size-3 shrink-0 text-phase-accent" aria-hidden />
        <span className="truncate">{current.label}</span>
        <ChevronDownIcon className="size-3 shrink-0 opacity-60" aria-hidden />
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="start"
        side="top"
        sideOffset={8}
        className="w-[min(21rem,calc(100vw-2rem))] p-1.5"
      >
        <DropdownMenuRadioGroup
          value={value}
          onValueChange={(next) => {
            if (isAssistantModelId(next)) onChange(next);
          }}
        >
          {TIERS.map((tier, index) => {
            const tierModels = models.filter((model) => model.tier === tier.key);
            if (tierModels.length === 0) return null;
            return (
              <DropdownMenuGroup key={tier.key}>
                {index > 0 ? <DropdownMenuSeparator /> : null}
                <DropdownMenuLabel className="flex items-center gap-1.5">
                  <tier.icon className="size-3 text-phase-accent" aria-hidden />
                  <span className="eyebrow text-[0.625rem] text-muted-foreground">{tier.label}</span>
                  <span className="truncate text-[0.6875rem] font-normal text-muted-foreground/60">
                    {tier.hint}
                  </span>
                </DropdownMenuLabel>
                {tierModels.map((model) => (
                  <DropdownMenuRadioItem
                    key={model.id}
                    value={model.id}
                    className="items-start py-1.5"
                  >
                    <span className="flex min-w-0 flex-col gap-0.5">
                      <span className="flex items-baseline gap-1.5">
                        <span className="truncate text-[0.8125rem] font-medium">{model.label}</span>
                        <span className="mono-data shrink-0 text-[0.5625rem] tracking-wide text-muted-foreground/60 uppercase">
                          {model.vendor}
                        </span>
                      </span>
                      <span className="text-[0.6875rem] leading-5 text-muted-foreground">
                        {model.blurb}
                      </span>
                    </span>
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuGroup>
            );
          })}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
