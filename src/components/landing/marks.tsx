import type { SVGProps } from "react";

/**
 * The INTEGRAZOO brand mark: a cattle ear tag (brinco). Mirrors
 * src/app/icon.svg. The ear tag is the product's spine — every animal is
 * identified by its brinco — so it recurs across the landing as a meaningful
 * motif, not decoration.
 */
export function EarTag({
  title,
  ...props
}: SVGProps<SVGSVGElement> & { title?: string }) {
  return (
    <svg
      viewBox="0 0 100 100"
      fill="none"
      role={title ? "img" : "presentation"}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      {...props}
    >
      {title ? <title>{title}</title> : null}
      {/* pin / stem */}
      <rect x="45" y="14" width="10" height="20" rx="5" fill="currentColor" opacity="0.45" />
      {/* tag body */}
      <path
        d="M30 40 q0 -8 8 -8 h24 q8 0 8 8 v22 q0 16 -20 24 q-20 -8 -20 -24 z"
        fill="currentColor"
      />
      {/* attachment hole */}
      <circle cx="50" cy="46" r="6.5" fill="var(--lp-hole, #fff)" />
    </svg>
  );
}

/** A realistic brinco chip: tag glyph + tabular number, as used to label
 *  every animal in the app. */
export function BrincoChip({
  number,
  tone = "mint",
  className = "",
}: {
  number: string;
  tone?: "mint" | "amber" | "white";
  className?: string;
}) {
  const tones: Record<string, string> = {
    mint: "background:var(--lp-mint);color:#08603e",
    amber: "background:#fdf2d6;color:var(--lp-amber-ink)",
    white: "background:#fff;color:var(--lp-green)",
  };
  return (
    <span
      className={`lp-tnum inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-sm font-semibold ${className}`}
      style={{ ...styleFrom(tones[tone]), ["--lp-hole" as string]: "currentColor" }}
    >
      <EarTag style={{ width: 14, height: 14, color: "currentColor", ["--lp-hole" as string]: "transparent" }} />
      {number}
    </span>
  );
}

function styleFrom(s: string): React.CSSProperties {
  const out: Record<string, string> = {};
  for (const part of s.split(";")) {
    const [k, v] = part.split(":");
    if (k && v) out[k.trim().replace(/-([a-z])/g, (_, c) => c.toUpperCase())] = v.trim();
  }
  return out as React.CSSProperties;
}
