import { cn } from "@/lib/utils";

/**
 * Canonical page header for every dashboard/admin screen.
 *
 * The title uses the display slab (Bitter, --font-display) so app screens
 * share the landing page's "field ledger" voice. Body/labels stay on Inter.
 * Put primary actions (e.g. "Cadastrar Animal") in `actions`.
 */
export function PageHeader({
  title,
  description,
  actions,
  className,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between",
        className,
      )}
    >
      <div className="min-w-0">
        <h1 className="font-[family-name:var(--font-display)] text-[clamp(1.55rem,1rem+1.8vw,2rem)] font-extrabold leading-tight tracking-tight text-ink text-balance">
          {title}
        </h1>
        {description && (
          <p className="mt-1.5 text-sm text-muted-foreground sm:text-[15px]">
            {description}
          </p>
        )}
      </div>
      {actions && (
        <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>
      )}
    </div>
  );
}
