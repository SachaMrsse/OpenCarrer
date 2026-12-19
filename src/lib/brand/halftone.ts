// Reads the halftone dots generated from the robin photo (see robin-dots.ts).

export interface HalftoneData {
  cols: number;
  rows: number;
  palette: string[];
  dots: string;
}

export interface Dot {
  x: number;
  y: number;
  r: number;
}

/** Groups dots by ink color, so the SVG has one <g fill> per ink instead of one fill per dot. */
export function inks(data: HalftoneData): { color: string; dots: Dot[] }[] {
  const groups = data.palette.map((color) => ({ color, dots: [] as Dot[] }));
  for (const item of data.dots.split(";")) {
    const [x, y, r, c] = item.split(",").map(Number);
    groups[c]?.dots.push({ x, y, r });
  }
  return groups.filter((g) => g.dots.length > 0);
}
