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

const noticeButton = "action action-small";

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
    <p className="mt-2 font-semibold tabular-nums">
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
      className={cn("rounded-lg border-2 bg-card p-5", tone === "warning" ? "border-destructive" : "border-foreground")}
    >
      <div className="flex gap-3">
        <Icon className={cn("mt-0.5 size-5 shrink-0", tone === "warning" && "text-destructive")} aria-hidden />
        <div className="min-w-0 flex-1">
          <h2 className="text-base font-bold">{title}</h2>
          <div className="mt-1 text-[0.9375rem]/6">{children}</div>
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
