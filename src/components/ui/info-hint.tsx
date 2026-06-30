'use client';

import { ReactNode } from 'react';
import { HelpCircle } from 'lucide-react';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { cn } from '@/lib/utils';

interface InfoHintProps {
  /** Short bold title shown at the top of the hint (e.g. the full term). */
  title?: string;
  /** Plain-language explanation, written for a non-technical reader. */
  children: ReactNode;
  /** Accessible label for the trigger button. */
  label?: string;
  className?: string;
}

/**
 * A small, tap-friendly "(?)" affordance that explains a term in plain
 * language. Uses a Popover (opens on click/tap) instead of a hover tooltip so
 * it works reliably on touch devices — the primary device for field use.
 *
 * `stopPropagation` keeps taps from bubbling to a clickable parent (metric
 * tile, accordion header).
 */
export function InfoHint({
  title,
  children,
  label = 'O que isto significa?',
  className,
}: InfoHintProps) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={label}
          onClick={(e) => e.stopPropagation()}
          className={cn(
            'inline-flex h-6 w-6 items-center justify-center rounded-full text-muted-foreground/60 transition-colors hover:bg-muted hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
            className,
          )}
        >
          <HelpCircle className="h-4 w-4" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-64 text-sm leading-relaxed"
        onClick={(e) => e.stopPropagation()}
      >
        {title && <p className="mb-1 font-bold text-foreground">{title}</p>}
        <p className="text-muted-foreground">{children}</p>
      </PopoverContent>
    </Popover>
  );
}
