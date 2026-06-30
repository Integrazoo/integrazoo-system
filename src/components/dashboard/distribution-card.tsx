import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

/**
 * Horizontal bar breakdown (by status, by sex…). Each row pairs a badge/label
 * with a count, a proportional bar, and a percentage.
 */
export function DistributionCard({
  title,
  total,
  rows,
}: {
  title: string;
  total: number;
  rows: { key: string; label: React.ReactNode; count: number }[];
}) {
  return (
    <Card className="gap-0">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-semibold text-ink">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {rows.map((r) => {
            const pct = total > 0 ? ((r.count / total) * 100).toFixed(1) : "0";
            return (
              <div key={r.key} className="flex items-center justify-between gap-3">
                {r.label}
                <div className="flex flex-1 items-center justify-end gap-3">
                  <span className="w-6 text-right text-sm font-medium tabular-nums">
                    {r.count}
                  </span>
                  <div className="h-1.5 w-28 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-primary transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="w-10 text-right text-xs text-muted-foreground tabular-nums">
                    {pct}%
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
