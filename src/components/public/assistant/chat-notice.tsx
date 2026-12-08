"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  ArrowRightIcon,
  ClockIcon,
  InfoIcon,
  RotateCcwIcon,
  TriangleAlertIcon,
  WifiOffIcon,
  ZapIcon,
  type LucideIcon,
} from "lucide-react";
import { CornerTicks } from "@/components/public/sections/section-shell";
import { describeReset, type ChatFailure } from "./chat-failure";
import { cn } from "cn";

/**
 * What the visitor sees when a question does not get answered.
 *
 * Every variant ends in something to do. A dead end on a public page is a
 * visitor lost, and this particular page has an obvious escape hatch: the
 * written portfolio says everything the assistant would have said, so each
 * card that cannot be retried points at it instead.
 *
 * A busy free model and an exhausted rate limit look identical from the
 * outside and are opposite problems - one wants a different model, the other
 * wants time - so they get different icons, different wording and different
 * buttons.
 */

const noticeButton =
  "inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border/80 bg-card/70 px-3 text-xs font-medium transition duration-300 hover:-translate-y-0.5 hover:border-phase-accent/40 hover:text-phase-accent focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none";

/** Ticks once a second, and only while there is something to count down to. */
function Countdown({ resetAt }: { resetAt: Date | null }) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!resetAt) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [resetAt]);

  const label = describeReset(resetAt, now);
  if (!label) return null;
  return (
    <p className="mono-data mt-2 text-[0.625rem] tracking-wide text-muted-foreground/80 uppercase">
      Resets {label}
    </p>
  );
}

function NoticeCard({
  icon: Icon,
  tone = "neutral",
  title,
  children,
  actions,
}: {
  icon: LucideIcon;
  tone?: "neutral" | "warning";
  title: string;
  children: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div
      role="status"
      className={cn(
        "panel relative overflow-hidden p-4",
        tone === "warning" && "border-destructive/20",
      )}
    >
      <CornerTicks className="[--tick-inset:0.5rem] [--tick-len:8px]" />
      <div className="flex gap-3">
        <span
          className={cn(
            "mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg ring-1 ring-border/80 ring-inset",
            tone === "warning"
              ? "bg-destructive/10 text-destructive"
              : "bg-phase-accent-soft/70 text-phase-accent",
          )}
        >
          <Icon className="size-3.5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-semibold tracking-tight">{title}</h3>
          <div className="mt-1 text-[0.8125rem]/6 text-muted-foreground">{children}</div>
          {actions ? <div className="mt-3 flex flex-wrap gap-2">{actions}</div> : null}
        </div>
      </div>
    </div>
  );
}

function PortfolioLink({ children = "Read the portfolio instead" }: { children?: ReactNode }) {
  return (
    <Link href="/classic" className={noticeButton}>
      {children}
      <ArrowRightIcon className="size-3.5" aria-hidden />
    </Link>
  );
}

export function ChatNotice({
  failure,
  onRetry,
  onChooseModel,
}: {
  failure: ChatFailure;
  /** Re-sends the question that failed. */
  onRetry: () => void;
  /** Opens the model picker, for the one failure a different model fixes. */
  onChooseModel: () => void;
}) {
  switch (failure.kind) {
    case "aborted":
      return null;

    case "rate-limited":
      return (
        <NoticeCard icon={ClockIcon} title="Easy there">
          <p>{failure.message}</p>
          <Countdown resetAt={failure.resetAt} />
          <div className="mt-3 flex flex-wrap gap-2">
            <PortfolioLink />
          </div>
        </NoticeCard>
      );

    case "model-busy":
      return (
        <NoticeCard
          icon={ZapIcon}
          title="That model is busy"
          actions={
            <>
              <button type="button" onClick={onChooseModel} className={noticeButton}>
                <ZapIcon className="size-3.5" aria-hidden />
                Choose another model
              </button>
              <button type="button" onClick={onRetry} className={noticeButton}>
                <RotateCcwIcon className="size-3.5" aria-hidden />
                Try again
              </button>
            </>
          }
        >
          <p>{failure.message}</p>
        </NoticeCard>
      );

    case "disabled":
      return (
        <NoticeCard icon={InfoIcon} title="The assistant is off right now" actions={<PortfolioLink />}>
          <p>{failure.message}</p>
        </NoticeCard>
      );

    case "misconfigured":
      return (
        <NoticeCard
          icon={TriangleAlertIcon}
          tone="warning"
          title="The assistant is not available"
          actions={<PortfolioLink />}
        >
          <p>{failure.message}</p>
        </NoticeCard>
      );

    case "offline":
      return (
        <NoticeCard
          icon={WifiOffIcon}
          title="You appear to be offline"
          actions={
            <button type="button" onClick={onRetry} className={noticeButton}>
              <RotateCcwIcon className="size-3.5" aria-hidden />
              Try again
            </button>
          }
        >
          <p>{failure.message}</p>
        </NoticeCard>
      );

    default:
      return (
        <NoticeCard
          icon={TriangleAlertIcon}
          tone="warning"
          title="That did not go through"
          actions={
            <>
              <button type="button" onClick={onRetry} className={noticeButton}>
                <RotateCcwIcon className="size-3.5" aria-hidden />
                Try again
              </button>
              <PortfolioLink />
            </>
          }
        >
          <p>{failure.message}</p>
        </NoticeCard>
      );
  }
}
