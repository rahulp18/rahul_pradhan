"use client";

import { useState } from "react";
import { MenuIcon } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

export type NavItem = { href: string; label: string };

/** Small leaf client component: focus trap/restore comes from the base-ui dialog primitive. */
export function MobileNav({ items, tourHref }: { items: NavItem[]; tourHref: string }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <div className="md:hidden">
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger
          aria-label="Open menu"
          className="grid size-10 place-items-center rounded-full border border-border/80 bg-card/60 outline-none backdrop-blur-sm transition-colors hover:border-phase-accent/40 hover:text-phase-accent focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <MenuIcon className="size-5" aria-hidden />
        </SheetTrigger>
        <SheetContent side="right" className="bg-phase-bg p-5">
          <SheetHeader className="px-0">
            <SheetTitle className="eyebrow text-phase-accent">Menu</SheetTitle>
          </SheetHeader>
          <nav aria-label="Mobile">
            <ul className="flex flex-col">
              {items.map((i) => (
                <li key={i.href}>
                  <a
                    href={i.href}
                    onClick={(e) => {
                      // Close first, then jump: the scroll lock restores scroll on unlock and could undo the jump.
                      e.preventDefault();
                      close();
                      const href = i.href;
                      requestAnimationFrame(() => requestAnimationFrame(() => {
                        window.location.assign(href);
                      }));
                    }}
                    className="flex min-h-12 items-center rounded-xl px-3 text-base font-medium outline-none transition-colors hover:bg-phase-accent-soft hover:text-phase-accent focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    {i.label}
                  </a>
                </li>
              ))}
              <li className="mt-3 border-t pt-3">
                <a
                  href={tourHref}
                  className="flex min-h-12 items-center justify-center rounded-full bg-phase-accent px-3 text-base font-medium text-phase-accent-foreground shadow-[var(--elev-1)] outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  Take the 3D tour
                </a>
              </li>
            </ul>
          </nav>
        </SheetContent>
      </Sheet>
    </div>
  );
}
