import { InfoHint } from "./info-hint";

/**
 * A single reproductive/performance indicator. Leads with a plain-language
 * label and keeps the technical acronym small and secondary, with an optional
 * tap-to-read definition — so a farmer never has to know what "IEP" means to
 * read the number.
 */
export function MetricTile({
  label,
  acronym,
  value,
  unit,
  info,
  className,
}: {
  label: string;
  acronym?: string;
  value: string;
  unit?: string;
  info?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <div className="flex items-center gap-1 text-xs text-muted-foreground">
        <span className="font-medium leading-tight">{label}</span>
        {acronym && (
          <span className="text-muted-foreground/60">({acronym})</span>
        )}
        {info && <InfoHint label={label}>{info}</InfoHint>}
      </div>
      <p className="mt-1 text-2xl font-bold tabular-nums text-ink">{value}</p>
      {unit && <p className="text-xs text-muted-foreground">{unit}</p>}
    </div>
  );
}
