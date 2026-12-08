import type { ToolUIPart } from "ai";
import { TriangleAlertIcon } from "lucide-react";
import { isAssistantNotFound } from "@/lib/assistant-results";
import type { AssistantUITools } from "../types";
import { EmptyResult } from "./result-frame";
import { ContactResult, SearchResult } from "./contact-results";
import { EducationResult, ExperienceResult, SkillsResult } from "./profile-results";
import { ProjectDetailResult, ProjectListResult } from "./project-results";

/**
 * One tool call, from "it is running" to the card it produces.
 *
 * The status line is not decoration. A tool call is the part of the answer
 * with no tokens streaming behind it, so without a visible step the UI simply
 * stops for a second or two and reads as broken. Naming the step also sets an
 * expectation for what is about to appear, which is why each label says what
 * is being read rather than "thinking".
 */

export type AssistantToolPart = ToolUIPart<AssistantUITools>;

const RUNNING_LABELS: Record<keyof AssistantUITools, string> = {
  showProjects: "Looking through the projects",
  showProject: "Opening the case study",
  showSkills: "Reading the skill matrix",
  showExperience: "Walking the work history",
  showEducation: "Checking the qualifications",
  showContact: "Fetching the contact details",
  searchPortfolio: "Searching the whole portfolio",
};

function toolName(part: AssistantToolPart): keyof AssistantUITools {
  return part.type.slice("tool-".length) as keyof AssistantUITools;
}

function ToolStatus({ label }: { label: string }) {
  return (
    <p className="mono-data inline-flex items-center gap-2 rounded-full border border-border/70 bg-card/60 px-3 py-1.5 text-[0.625rem] tracking-wide text-muted-foreground uppercase backdrop-blur-sm">
      <span className="status-dot" aria-hidden />
      {label}
      <span aria-hidden className="chat-ellipsis" />
    </p>
  );
}

function ToolFailed({ label }: { label: string }) {
  return (
    <p className="mono-data inline-flex items-center gap-2 rounded-full border border-destructive/30 bg-destructive/5 px-3 py-1.5 text-[0.625rem] tracking-wide text-destructive uppercase">
      <TriangleAlertIcon className="size-3" aria-hidden />
      {label} failed
    </p>
  );
}

export function ToolResult({ part }: { part: AssistantToolPart }) {
  const name = toolName(part);
  const label = RUNNING_LABELS[name] ?? "Reading the portfolio";

  if (part.state === "input-streaming" || part.state === "input-available") {
    return <ToolStatus label={label} />;
  }
  if (part.state === "output-error") {
    return <ToolFailed label={label} />;
  }
  if (part.state !== "output-available") {
    // approval-requested and friends: this assistant has no write tools, so
    // nothing should ever reach here. Render nothing rather than guess.
    return null;
  }

  switch (part.type) {
    case "tool-showProjects":
      return <ProjectListResult result={part.output} />;

    case "tool-showProject":
      return isAssistantNotFound(part.output) ? (
        <EmptyResult>That project is not on the portfolio.</EmptyResult>
      ) : (
        <ProjectDetailResult project={part.output} />
      );

    case "tool-showSkills":
      return <SkillsResult result={part.output} />;

    case "tool-showExperience":
      return <ExperienceResult result={part.output} />;

    case "tool-showEducation":
      return <EducationResult result={part.output} />;

    case "tool-showContact":
      return isAssistantNotFound(part.output) ? (
        <EmptyResult>No contact details are published yet.</EmptyResult>
      ) : (
        <ContactResult result={part.output} />
      );

    case "tool-searchPortfolio":
      return <SearchResult result={part.output} />;

    default:
      return null;
  }
}
