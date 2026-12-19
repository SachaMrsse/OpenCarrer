import { cn } from "@/lib/utils";

// The Robin mark: a small pixel-art robin facing right, square pixels on a 13x12 grid.
// "#" is ink, "o" is the orange breast, "." is empty (the eye is a hole).
const BIRD = [
  ".......###...",
  "......#####..",
  "......##.####",
  ".....######..",
  "...####oo##..",
  ".###ooooo##..",
  "####oooooo#..",
  "##.#ooooo#...",
  "....#####....",
  ".....####....",
  ".....#..#....",
  "....##.##....",
];

const W = BIRD[0].length;
const H = BIRD.length;
const pixels = (ch: string) =>
  BIRD.flatMap((row, y) => [...row].map((c, x) => (c === ch ? { x, y } : null)).filter(Boolean)) as {
    x: number;
    y: number;
  }[];
const INK = pixels("#");
const BREAST = pixels("o");
// Outline: the bird's pixels that touch the outside (used for the "not marked" state).
const ALL = new Set([...INK, ...BREAST].map((p) => `${p.x},${p.y}`));
const OUTLINE = [...INK, ...BREAST].filter(({ x, y }) =>
  [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ].some(([dx, dy]) => !ALL.has(`${x + dx},${y + dy}`)),
);

/**
 * The bird alone. `breast` paints the robin's chest (default: same ink).
 * `filled={false}` draws only the outline (used for "not marked" toggles).
 */
export function PixelRobin({
  className,
  breast,
  filled = true,
  title,
}: {
  className?: string;
  breast?: string;
  filled?: boolean;
  title?: string;
}) {
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      shapeRendering="crispEdges"
      className={cn("inline-block", className)}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable="false"
    >
      {filled ? (
        <>
          <g fill="currentColor">
            {INK.map((p) => (
              <rect key={`i${p.x}-${p.y}`} x={p.x} y={p.y} width={1.02} height={1.02} />
            ))}
          </g>
          <g fill={breast ?? "currentColor"}>
            {BREAST.map((p) => (
              <rect key={`b${p.x}-${p.y}`} x={p.x} y={p.y} width={1.02} height={1.02} />
            ))}
          </g>
        </>
      ) : (
        <g fill="currentColor">
          {OUTLINE.map((p) => (
            <rect key={`o${p.x}-${p.y}`} x={p.x} y={p.y} width={1.02} height={1.02} />
          ))}
        </g>
      )}
    </svg>
  );
}
