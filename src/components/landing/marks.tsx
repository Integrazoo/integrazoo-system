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
