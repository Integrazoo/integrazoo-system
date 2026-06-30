import Link from "next/link";
import { ChevronRight, type LucideIcon } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { InfoHint } from "./info-hint";

export type AlertItem = {
  key: string;
  /** When set, the whole row links here (gets a chevron + hover affordance). */
  href?: string;
  /** Bold leading identifier — usually the ear tag. */
  primary: string;
  /** Optional animal name shown next to the ear tag. */
  secondary?: string | null;
  /** Optional second line (e.g. "Vacinação · Aftosa"). */
  meta?: string | null;
  /** Optional date shown on the right (hidden on small screens). */
  date?: string | null;
  /** Prefix for the date, e.g. "até ". */
  datePrefix?: string;
  badge: { label: string; className: string };
};

/**
 * A card whose body is a list of animal "things that need attention" rows
 * (upcoming handlings, withdrawals, expected calvings). Centralises the row
 * affordance — 44px touch target, hover tint, focus ring, trailing chevron —
 * so every actionable list on the dashboard behaves identically.
 */
export function AlertListCard({
  icon: Icon,
  title,
  info,
  headerBadge,
  items,
  empty,
  className,
}: {
  icon: LucideIcon;
  title: string;
  /** Optional plain-language explanation of the section. */
  info?: { label: string; description: React.ReactNode };
  headerBadge?: { label: string; className: string } | null;
  items: AlertItem[];
  empty: { icon: LucideIcon; text: string };
  className?: string;
}) {
  return (
    <Card className={cn("gap-0", className)}>
      <CardHeader className="pb-3">
        <CardTitle className="flex flex-wrap items-center justify-between gap-2 text-sm font-semibold text-ink">
          <span className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] bg-primary-light text-primary">
              <Icon className="h-3.5 w-3.5" />
            </span>
            <span className="flex items-center gap-1">
              {title}
              {info && <InfoHint label={info.label}>{info.description}</InfoHint>}
            </span>
          </span>
          {headerBadge && (
            <Badge
              variant="outline"
              className={cn("font-medium", headerBadge.className)}
            >
              {headerBadge.label}
            </Badge>
          )}
        </CardTitle>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col">
        {items.length > 0 ? (
          <ul className="divide-y">
            {items.map((it) => {
              const content = (
                <>
                  <div className="min-w-0">
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="text-sm font-medium">{it.primary}</span>
                      {it.secondary && (
                        <span className="truncate text-xs text-muted-foreground">
                          {it.secondary}
                        </span>
                      )}
                    </div>
                    {it.meta && (
                      <p className="truncate text-xs text-muted-foreground">
                        {it.meta}
                      </p>
                    )}
                  </div>
                  <div className="flex shrink-0 items-center gap-2.5">
                    {it.date && (
                      <span className="hidden tabular-nums text-xs text-muted-foreground md:block">
                        {it.datePrefix}
                        {it.date}
                      </span>
                    )}
                    <Badge
                      variant="outline"
                      className={cn(
                        "min-w-[5rem] justify-center text-xs font-semibold tabular-nums",
                        it.badge.className,
                      )}
                    >
                      {it.badge.label}
                    </Badge>
                    {it.href && (
                      <ChevronRight className="size-4 shrink-0 text-muted-foreground/40" />
                    )}
                  </div>
                </>
              );

              return (
                <li key={it.key}>
                  {it.href ? (
                    <Link
                      href={it.href}
                      className="-mx-2 flex min-h-11 items-center justify-between gap-3 rounded-md px-2 transition-colors hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {content}
                    </Link>
                  ) : (
                    <div className="flex min-h-11 items-center justify-between gap-3">
                      {content}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center gap-2.5 py-6 text-center min-h-[96px]">
            <span className="grid size-10 place-items-center rounded-full bg-primary-light/50 text-primary/60">
              <empty.icon className="h-5 w-5" />
            </span>
            <p className="max-w-[28ch] text-sm text-muted-foreground">{empty.text}</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
