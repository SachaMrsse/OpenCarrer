import { inks } from "@/lib/brand/halftone";
import { ROBIN_COARSE, ROBIN_FINE } from "@/lib/brand/robin-dots";
import { cn } from "@/lib/utils";

// Decoded once per process: the print never changes.
const FINE = { ...ROBIN_FINE, groups: inks(ROBIN_FINE) };
const COARSE = { ...ROBIN_COARSE, groups: inks(ROBIN_COARSE) };

// Mono: every ink in one color (currentColor), the dots of all inks merged.
const monoOf = (groups: typeof FINE.groups) => groups.flatMap((g) => g.dots);
const FINE_MONO = monoOf(FINE.groups);
const COARSE_MONO = monoOf(COARSE.groups);

/**
 * The Robin mascot: a real robin photo (CC0) printed as a halftone, dots whose size follows
 * the shade of the photo. Decorative SVG.
 * - `mono`: one ink (currentColor) with round dots, like a printed poster: cream on orange, ink on paper.
 * - default: the photo's own colors, as square pixels.
 * - `coarse`: the light version for small sizes.
 */
export function HalftoneRobin({
  className,
  coarse = false,
  mono = false,
}: {
  className?: string;
  coarse?: boolean;
  mono?: boolean;
}) {
  const d = coarse ? COARSE : FINE;
  const id = `${coarse ? "robin-coarse" : "robin-fine"}${mono ? "-mono" : ""}`;
  return (
    <svg
      shapeRendering={mono ? "geometricPrecision" : "crispEdges"}
      viewBox={`0 0 ${d.cols} ${d.rows}`}
      className={cn("block", className)}
      aria-hidden="true"
      focusable="false"
    >
      {/* The photo's edges fade out instead of cutting the tail and the twig. */}
      <defs>
        <linearGradient id={`${id}-v`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0.82" stopColor="#fff" />
          <stop offset="1" stopColor="#000" />
        </linearGradient>
        <linearGradient id={`${id}-h`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0.86" stopColor="#fff" />
          <stop offset="1" stopColor="#000" />
        </linearGradient>
        <mask id={`${id}-m`} maskContentUnits="objectBoundingBox">
          <rect width="1" height="1" fill={`url(#${id}-v)`} />
        </mask>
        <mask id={`${id}-m2`} maskContentUnits="objectBoundingBox">
          <rect width="1" height="1" fill={`url(#${id}-h)`} />
        </mask>
      </defs>
      <g mask={`url(#${id}-m)`}>
        <g mask={`url(#${id}-m2)`}>
          {mono ? (
            <g fill="currentColor">
              {(coarse ? COARSE_MONO : FINE_MONO).map((p, i) => (
                <circle key={i} cx={p.x} cy={p.y} r={+(p.r * 0.92).toFixed(2)} />
              ))}
            </g>
          ) : (
            d.groups.map((g) => (
              <g key={g.color} fill={g.color}>
                {g.dots.map((p, i) => {
                  // Square pixel with the same ink area as the round dot (side = r × √π).
                  const side = +(p.r * 1.772).toFixed(2);
                  return (
                    <rect
                      key={i}
                      x={+(p.x - side / 2).toFixed(2)}
                      y={+(p.y - side / 2).toFixed(2)}
                      width={side}
                      height={side}
                    />
                  );
                })}
              </g>
            ))
          )}
        </g>
      </g>
    </svg>
  );
}
