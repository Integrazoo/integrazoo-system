'use client';

import { ReactNode, useEffect, useId, useState } from 'react';
import { ChevronDown, type LucideIcon } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface CollapsibleSectionProps {
  icon: LucideIcon;
  title: string;
  /** Plain-language one-liner describing what is inside this section. */
  description?: string;
  /** Optional count chip rendered next to the title (e.g. number of records). */
  badge?: ReactNode;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
  /**
   * Defer mounting children until the section is first opened. Keeps heavy
   * blocks (charts, lists, network fetches) from all loading at once. Once
   * opened, the content stays mounted (hidden when collapsed) so its state
   * and data are preserved.
   */
  defer?: boolean;
  className?: string;
}

export function CollapsibleSection({
  icon: Icon,
  title,
  description,
  badge,
  open,
  onToggle,
  children,
  defer = true,
  className,
}: CollapsibleSectionProps) {
  const [hasOpened, setHasOpened] = useState(open);
  const panelId = useId();

  useEffect(() => {
    if (open) setHasOpened(true);
  }, [open]);

  const shouldRender = defer ? hasOpened : true;

  return (
    <Card className={cn('overflow-hidden !gap-0 !py-0', className)}>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={panelId}
        className="flex w-full items-center gap-3 px-4 py-4 text-left transition-colors hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:px-5"
      >
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-light text-primary">
          <Icon className="h-5 w-5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2">
            <span className="truncate text-[15px] font-bold text-foreground">
              {title}
            </span>
            {badge}
          </span>
          {description && (
            <span className="mt-0.5 block truncate text-[13px] text-muted-foreground">
              {description}
            </span>
          )}
        </span>
        <ChevronDown
          className={cn(
            'h-5 w-5 shrink-0 text-muted-foreground transition-transform duration-200',
            open && 'rotate-180',
          )}
          aria-hidden
        />
      </button>

      {shouldRender && (
        <div
          id={panelId}
          hidden={!open}
          className="border-t border-border px-4 py-5 sm:px-5 animate-in fade-in-0 duration-200"
        >
          {children}
        </div>
      )}
    </Card>
  );
}
