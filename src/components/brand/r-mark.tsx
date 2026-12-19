import { R_DOTS, R_DOTS_SMALL, R_MASK, R_MASK_SMALL } from "@/lib/brand/r-mark";
import { cn } from "@/lib/utils";

/** The halftone R alone, in currentColor. */
export function HalftoneR({ className, small = false }: { className?: string; small?: boolean }) {
  const mask = small ? R_MASK_SMALL : R_MASK;
  const dots = small ? R_DOTS_SMALL : R_DOTS;
  return (
    <svg
      viewBox={`0 0 ${mask[0].length} ${mask.length}`}
      className={cn("inline-block", className)}
      aria-hidden="true"
      focusable="false"
    >
      <g fill="currentColor">
        {dots.map((d, i) => (
          <circle key={i} cx={d.cx} cy={d.cy} r={d.r} />
        ))}
      </g>
    </svg>
  );
}
