"use client";

import { useState, type CSSProperties } from "react";
import Image from "next/image";
import { cn } from "cn";

/**
 * A project's picture. Without a cover, or when the cover fails to load, the
 * plate shows what the project is made of, each name set to fill the width.
 *
 * The names are decoration here (the same list is written out beside every
 * plate), so the whole thing is hidden from assistive tech.
 */
export function ProjectPlate({
  coverUrl,
  names,
  tone = "solid",
  sizes,
  className,
}: {
  coverUrl: string | null;
  /** Technologies, most important first. The first three are drawn. */
  names: string[];
  /** Both use the project colour: as the ground, or as the lettering. */
  tone?: "solid" | "quiet";
  sizes: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const lines = names.slice(0, 3);
  // The type is as large as the longest line allows across, or the number of
  // lines allows down, whichever is smaller. So it fits a plate of any shape.
  const longest = Math.max(4, ...lines.map((line) => line.length));
  const fit = { "--fit-x": 88 / (longest * 0.7), "--fit-y": 78 / Math.max(lines.length, 2) } as CSSProperties;

  return (
    <div
      aria-hidden
      className={cn(
        "plate relative overflow-hidden rounded-lg",
        tone === "solid" ? "bg-phase-accent text-phase-accent-foreground" : "bg-card text-phase-accent",
        className,
      )}
    >
      <div className="absolute inset-0 flex flex-col justify-end p-[5cqw]" style={fit}>
        {lines.map((line) => (
          <span key={line} className="plate-line display whitespace-nowrap">
            {line}
          </span>
        ))}
      </div>
      {coverUrl && !failed ? (
        <Image
          src={coverUrl}
          alt=""
          fill
          sizes={sizes}
          unoptimized
          onError={() => setFailed(true)}
          className="object-cover"
        />
      ) : null}
    </div>
  );
}
