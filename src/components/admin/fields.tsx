"use client";

import { useId, useState, type ReactNode } from "react";
import { useController, useFormContext } from "react-hook-form";
import ReactMarkdown from "react-markdown";
import { ArrowDownIcon, ArrowUpIcon, PlusIcon, XIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";

type BaseProps = {
  name: string;
  label: string;
  description?: string;
};

function messageOf(error: unknown): string | undefined {
  if (!error || typeof error !== "object") return undefined;
  const e = error as { message?: unknown };
  return typeof e.message === "string" && e.message ? e.message : undefined;
}

function Shell({
  id,
  label,
  description,
  error,
  children,
}: {
  id: string;
  label: string;
  description?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {description ? (
        <p id={`${id}-desc`} className="text-xs text-muted-foreground">
          {description}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-err`} role="alert" className="text-xs text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function describedBy(id: string, description?: string, error?: string) {
  const ids = [description ? `${id}-desc` : null, error ? `${id}-err` : null]
    .filter(Boolean)
    .join(" ");
  return ids || undefined;
}

function useField(name: string) {
  const { control } = useFormContext();
  const { field, fieldState } = useController({ name, control });
  // useId keeps ids unique when one page renders several forms (guide stations).
  const uid = useId();
  const id = `${uid}-${name.replace(/\./g, "-")}`;
  return { field, error: messageOf(fieldState.error), id };
}

export function TextField({
  name,
  label,
  description,
  type = "text",
  disabled,
  placeholder,
}: BaseProps & {
  type?: "text" | "url" | "email" | "tel";
  disabled?: boolean;
  placeholder?: string;
}) {
  const { field, error, id } = useField(name);
  return (
    <Shell id={id} label={label} description={description} error={error}>
      <Input
        {...field}
        id={id}
        type={type}
        disabled={disabled}
        placeholder={placeholder}
        value={(field.value as string | undefined) ?? ""}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, description, error)}
      />
    </Shell>
  );
}

export function DateField({
  name,
  label,
  description,
  disabled,
}: BaseProps & { disabled?: boolean }) {
  const { field, error, id } = useField(name);
  return (
    <Shell id={id} label={label} description={description} error={error}>
      <Input
        {...field}
        id={id}
        type="date"
        disabled={disabled}
        value={(field.value as string | undefined) ?? ""}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, description, error)}
      />
    </Shell>
  );
}

export function TextareaField({
  name,
  label,
  description,
  rows = 4,
}: BaseProps & { rows?: number }) {
  const { field, error, id } = useField(name);
  return (
    <Shell id={id} label={label} description={description} error={error}>
      <Textarea
        {...field}
        id={id}
        rows={rows}
        value={(field.value as string | undefined) ?? ""}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, description, error)}
      />
    </Shell>
  );
}

export function SelectField({
  name,
  label,
  description,
  options,
}: BaseProps & { options: readonly { value: string; label: string }[] }) {
  const { field, error, id } = useField(name);
  return (
    <Shell id={id} label={label} description={description} error={error}>
      <select
        {...field}
        id={id}
        value={(field.value as string | undefined) ?? ""}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, description, error)}
        className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive dark:bg-input/30"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value} className="bg-background">
            {o.label}
          </option>
        ))}
      </select>
    </Shell>
  );
}

export function SwitchField({
  name,
  label,
  description,
  onChange,
}: BaseProps & { onChange?: (checked: boolean) => void }) {
  const { field, error, id } = useField(name);
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center gap-3">
        <Switch
          id={id}
          checked={Boolean(field.value)}
          onCheckedChange={(v) => {
            field.onChange(v);
            onChange?.(v);
          }}
          onBlur={field.onBlur}
          aria-describedby={describedBy(id, description, error)}
        />
        <Label htmlFor={id}>{label}</Label>
      </div>
      {description ? (
        <p id={`${id}-desc`} className="text-xs text-muted-foreground">
          {description}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-err`} role="alert" className="text-xs text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function MarkdownField({
  name,
  label,
  description,
  rows = 8,
}: BaseProps & { rows?: number }) {
  const { field, error, id } = useField(name);
  const value = (field.value as string | undefined) ?? "";
  return (
    <Shell id={id} label={label} description={description} error={error}>
      <Tabs defaultValue="write">
        <TabsList>
          <TabsTrigger value="write">Write</TabsTrigger>
          <TabsTrigger value="preview">Preview</TabsTrigger>
        </TabsList>
        <TabsContent value="write">
          <Textarea
            {...field}
            id={id}
            rows={rows}
            value={value}
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy(id, description, error)}
          />
        </TabsContent>
        <TabsContent value="preview">
          <div className="min-h-24 rounded-lg border p-3 text-sm [&_a]:underline [&_h1]:text-lg [&_h1]:font-semibold [&_h2]:font-semibold [&_li]:ml-4 [&_li]:list-disc [&_p]:my-2">
            {value.trim() ? (
              <ReactMarkdown>{value}</ReactMarkdown>
            ) : (
              <p className="text-muted-foreground">Nothing to preview.</p>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </Shell>
  );
}

export function TagListField({
  name,
  label,
  description,
  placeholder = "Type and press Enter or comma",
}: BaseProps & { placeholder?: string }) {
  const { field, error, id } = useField(name);
  const [draft, setDraft] = useState("");
  const tags = Array.isArray(field.value) ? (field.value as string[]) : [];

  function add(raw: string) {
    const t = raw.trim();
    if (!t) return;
    if (!tags.some((x) => x.toLowerCase() === t.toLowerCase())) {
      field.onChange([...tags, t]);
    }
    setDraft("");
  }

  return (
    <Shell id={id} label={label} description={description} error={error}>
      <div className="flex flex-wrap gap-1.5">
        {tags.map((t) => (
          <span
            key={t}
            className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-0.5 text-xs"
          >
            {t}
            <button
              type="button"
              aria-label={`Remove ${t}`}
              onClick={() => field.onChange(tags.filter((x) => x !== t))}
              className="rounded outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <XIcon className="size-3" />
            </button>
          </span>
        ))}
      </div>
      <Input
        id={id}
        value={draft}
        placeholder={placeholder}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, description, error)}
        onChange={(e) => {
          const v = e.target.value;
          if (v.endsWith(",")) add(v.slice(0, -1));
          else setDraft(v);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            // Enter adds a tag; it must not submit the surrounding form.
            e.preventDefault();
            add(draft);
          }
        }}
        onBlur={() => {
          add(draft);
          field.onBlur();
        }}
      />
    </Shell>
  );
}

export function LinesField({
  name,
  label,
  description,
  addLabel = "Add line",
}: BaseProps & { addLabel?: string }) {
  const { field, error, id } = useField(name);
  const { formState } = useFormContext();
  const lines = Array.isArray(field.value) ? (field.value as string[]) : [];
  const rowErrors = (formState.errors[name] as unknown[] | undefined) ?? [];

  function set(next: string[]) {
    field.onChange(next);
  }
  function move(i: number, d: -1 | 1) {
    const j = i + d;
    if (j < 0 || j >= lines.length) return;
    const next = [...lines];
    [next[i], next[j]] = [next[j], next[i]];
    set(next);
  }

  return (
    <Shell id={id} label={label} description={description} error={error}>
      <ul className="flex flex-col gap-2">
        {lines.map((line, i) => {
          const rowError = messageOf(Array.isArray(rowErrors) ? rowErrors[i] : undefined);
          return (
            <li key={i} className="flex items-start gap-2">
              <Textarea
                id={i === 0 ? id : undefined}
                rows={2}
                value={line}
                aria-label={`${label} ${i + 1}`}
                aria-invalid={rowError ? true : undefined}
                onChange={(e) => {
                  const next = [...lines];
                  next[i] = e.target.value;
                  set(next);
                }}
                onBlur={field.onBlur}
                className={cn("flex-1")}
              />
              <div className="flex flex-col gap-1">
                <Button
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  aria-label={`Move ${label} ${i + 1} up`}
                  disabled={i === 0}
                  onClick={() => move(i, -1)}
                >
                  <ArrowUpIcon />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  aria-label={`Move ${label} ${i + 1} down`}
                  disabled={i === lines.length - 1}
                  onClick={() => move(i, 1)}
                >
                  <ArrowDownIcon />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  aria-label={`Remove ${label} ${i + 1}`}
                  onClick={() => set(lines.filter((_, k) => k !== i))}
                >
                  <XIcon />
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
      <div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => set([...lines, ""])}
        >
          <PlusIcon />
          {addLabel}
        </Button>
      </div>
    </Shell>
  );
}
