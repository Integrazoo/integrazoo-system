"use client";

import { Info } from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

/**
 * Tap/click-to-open explanation for a piece of zootechnical jargon (IEP, GMD,
 * carência…). Uses a Popover rather than a hover tooltip on purpose: the target
 * users are non-technical and often on a phone, where hover does not exist.
 * The label is always announced for screen readers.
 */
export function InfoHint({
  label,
  children,
  className,
}: {
  /** Plain-language name of the term, shown bold inside the popover. */
  label: string;
  /** The explanation body. */
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={`O que significa: ${label}?`}
          onClick={(e) => e.stopPropagation()}
          className={cn(
            "inline-grid size-5 place-items-center rounded-full text-muted-foreground/70 transition-colors hover:bg-primary-light hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            className,
          )}
        >
          <Info className="size-3.5" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-64 p-3"
        onClick={(e) => e.stopPropagation()}
      >
        <p className="mb-1 text-sm font-semibold text-ink">{label}</p>
        <div className="text-sm leading-relaxed text-muted-foreground">
          {children}
        </div>
      </PopoverContent>
    </Popover>
  );
}
