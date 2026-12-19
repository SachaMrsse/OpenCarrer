import { cn } from "@/lib/utils";

// Navigation pictograms drawn as a 7x7 dot matrix: the same printed-dot language as the
// halftone robin, instead of generic line icons. "#" is a dot.
const GLYPHS = {
  home: ["...#...", "..###..", ".#####.", "#######", ".##.##.", ".##.##.", ".##.##."],
  send: ["..#####", ".....##", "....#.#", "...#..#", "..#....", ".#.....", "#......"],
  calendar: [".#...#.", "#######", "#.....#", "#.#.#.#", "#.....#", "#.#.#.#", "#######"],
  people: [".#...#.", "###.###", ".#...#.", ".......", "###.###", "###.###", "......."],
  spark: ["...#...", "...#...", "..###..", "#######", "..###..", "...#...", "...#..."],
  inbox: ["#######", "#.....#", "#.....#", "##...##", "#.###.#", "#.....#", "#######"],
  person: ["..###..", "..###..", "..###..", ".......", ".#####.", "#######", "#######"],
  sliders: ["..#....", "#######", "..#....", ".......", ".....#.", "#######", ".....#."],
} as const;

export type DotGlyph = keyof typeof GLYPHS;

function DotIcon({ glyph, className }: { glyph: DotGlyph; className?: string }) {
  return (
    <svg viewBox="0 0 7 7" className={cn("inline-block", className)} aria-hidden="true" focusable="false">
      <g fill="currentColor">
        {GLYPHS[glyph].flatMap((row, y) =>
          [...row].map((c, x) => (c === "#" ? <circle key={`${x}-${y}`} cx={x + 0.5} cy={y + 0.5} r={0.44} /> : null)),
        )}
      </g>
    </svg>
  );
}

/** A ready-made icon component, for places that take `icon={...}`. */
export const dotIcon = (glyph: DotGlyph) => {
  const C = ({ className }: { className?: string; strokeWidth?: number }) => (
    <DotIcon glyph={glyph} className={className} />
  );
  C.displayName = `DotIcon(${glyph})`;
  return C;
};
