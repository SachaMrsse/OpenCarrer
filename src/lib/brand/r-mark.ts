// The Robin "R": a heavy grotesque R sampled on a 15x19 grid, printed as halftone dots.
// "#" full ink, "+" edge, "." paper. Dots shrink from left to right, like a screen gradient.
export const R_MASK = [
  "############...",
  "#############..",
  "##############.",
  "####+++++#####+",
  "####......####+",
  "####......+###+",
  "####......+###+",
  "####......####+",
  "####+++++#####.",
  "#############..",
  "#############..",
  "#############+.",
  "####.....+####.",
  "####......####+",
  "####......+###+",
  "####......+###+",
  "####......+###+",
  "####.......###+",
  "####.......####",
];

/** Coarse 9x11 version for small sizes (logo, site icon), where fine dots would blur. */
export const R_MASK_SMALL = [
  "#######+.",
  "########+",
  "##+...###",
  "##+...###",
  "##+...##+",
  "########.",
  "########.",
  "##+...##+",
  "##+...###",
  "##+...+##",
  "##+...+##",
];

export type Dot = { cx: number; cy: number; r: number };

/** Dots of a mask in a 1-unit grid: center and radius. */
function dotsOf(mask: string[], bold = false): Dot[] {
  const cols = mask[0].length;
  return mask
    .flatMap((row, y) =>
      [...row].map((c, x) => {
        const t = x / (cols - 1);
        // Bold (small sizes): fatter dots and no paper dots, so the R stays readable.
        const r = bold
          ? c === "#"
            ? 0.62 - 0.16 * t
            : c === "+"
              ? 0.3
              : 0
          : c === "#"
            ? 0.53 - 0.2 * t
            : c === "+"
              ? 0.2
              : 0.07;
        return { cx: x + 0.5, cy: y + 0.5, r: +r.toFixed(3) };
      }),
    )
    .filter((d) => d.r > 0);
}

export const R_DOTS = dotsOf(R_MASK);
export const R_DOTS_SMALL = dotsOf(R_MASK_SMALL, true);
