"use client";

import { useState } from "react";
import { MenuIcon } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

export type NavItem = { href: string; label: string };

/** Small leaf client component: focus trap/restore comes from the base-ui dialog primitive. */
export function MobileNav({ items }: { items: NavItem[] }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <div className="lg:hidden">
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger
          aria-label="Open menu"
          className="grid size-10 place-items-center rounded-md border-2 border-foreground transition-colors hover:bg-foreground hover:text-background"
        >
          <MenuIcon className="size-5" aria-hidden />
        </SheetTrigger>
        <SheetContent side="right" className="bg-phase-bg p-6">
          <SheetHeader className="px-0">
            <SheetTitle className="sr-only">Menu</SheetTitle>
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
                    className="wide -mx-3 flex min-h-14 items-center rounded-md px-3 text-2xl transition-colors hover:text-phase-accent"
                  >
                    {i.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </SheetContent>
      </Sheet>
    </div>
  );
}
