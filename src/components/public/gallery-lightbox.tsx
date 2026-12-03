"use client";

import { useCallback, useState } from "react";
import Image from "next/image";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";

type GalleryImage = { url: string; alt: string };

/** Responsive grid; each image opens a dialog lightbox (Esc closes, arrow keys navigate). */
export function GalleryLightbox({ images, title }: { images: GalleryImage[]; title: string }) {
  const [index, setIndex] = useState<number | null>(null);
  const count = images.length;

  const step = useCallback(
    (delta: number) => setIndex((i) => (i === null ? i : (i + delta + count) % count)),
    [count],
  );

  if (count === 0) return null;
  const current = index === null ? null : images[index];

  return (
    <>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {images.map((img, i) => (
          <li key={img.url}>
            <button
              type="button"
              onClick={() => setIndex(i)}
              className="group relative block aspect-video w-full cursor-zoom-in overflow-hidden rounded-xl border bg-muted outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <Image
                src={img.url}
                alt={img.alt}
                fill
                sizes="(min-width: 640px) 30vw, 45vw"
                unoptimized
                className="object-cover transition duration-300 group-hover:scale-105"
              />
              <span className="sr-only">Enlarge image</span>
            </button>
          </li>
        ))}
      </ul>

      <Dialog open={index !== null} onOpenChange={(open) => !open && setIndex(null)}>
        <DialogContent
          className="max-h-[92vh] w-full max-w-[calc(100%-1rem)] gap-3 p-3 sm:max-w-4xl"
          onKeyDown={(e) => {
            if (e.key === "ArrowRight") step(1);
            if (e.key === "ArrowLeft") step(-1);
          }}
        >
          <DialogTitle className="sr-only">{title} gallery</DialogTitle>
          <DialogDescription className="sr-only">
            Image {index === null ? 0 : index + 1} of {count}. Use the arrow keys to browse, Escape to close.
          </DialogDescription>
          {current ? (
            <div className="relative aspect-video w-full overflow-hidden rounded-lg bg-muted">
              <Image src={current.url} alt={current.alt} fill sizes="90vw" unoptimized className="object-contain" />
            </div>
          ) : null}
          {current?.alt ? <p className="px-1 text-sm text-muted-foreground">{current.alt}</p> : null}
          {count > 1 ? (
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => step(-1)}
                aria-label="Previous image"
                className="grid size-11 place-items-center rounded-full border outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <ChevronLeftIcon className="size-5" aria-hidden />
              </button>
              <span className="text-sm text-muted-foreground" aria-hidden>
                {index === null ? 0 : index + 1} / {count}
              </span>
              <button
                type="button"
                onClick={() => step(1)}
                aria-label="Next image"
                className="grid size-11 place-items-center rounded-full border outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <ChevronRightIcon className="size-5" aria-hidden />
              </button>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}
