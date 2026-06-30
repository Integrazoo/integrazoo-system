import Link from "next/link";
import { ChevronRight, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * One cell of the overview "pulse" strip. When `href` is set the whole cell is
 * a link into the matching section — the chevron + hover tint make that
 * affordance obvious, which matters for users who navigate by tapping cards
 * rather than the sidebar.
 */
export function StatCard({
  icon: Icon,
  iconTint,
  label,
  hint,
  href,
  children,
}: {
  icon: LucideIcon;
  iconTint: string;
  label: string;
  /** Footnote under the value (e.g. "12 ativos hoje"). */
  hint?: React.ReactNode;
  /** When set, the cell becomes a drill-in link. */
  href?: string;
  /** The headline value. */
  children: React.ReactNode;
}) {
  const inner = (
    <>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[13px] font-medium text-muted-foreground">
          {label}
        </span>
        <span
          className={cn(
            "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg",
            iconTint,
          )}
        >
          <Icon className="h-3.5 w-3.5" />
        </span>
      </div>

      {children}

      {hint && (
        <p className="mt-auto flex items-center gap-1 text-xs text-muted-foreground">
          <span className="truncate">{hint}</span>
          {href && (
            <ChevronRight className="size-3.5 shrink-0 text-primary transition-transform group-hover:translate-x-0.5" />
          )}
        </p>
      )}
    </>
  );

  if (href) {
    return (
      <Link
        href={href}
        className="group flex flex-col gap-2.5 bg-card p-5 transition-colors hover:bg-primary-light/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
      >
        {inner}
      </Link>
    );
  }

  return <div className="flex flex-col gap-2.5 bg-card p-5">{inner}</div>;
}
