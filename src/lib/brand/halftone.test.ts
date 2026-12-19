import { describe, expect, it } from "vitest";
import { inks } from "./halftone";
import { ROBIN_COARSE, ROBIN_FINE } from "./robin-dots";

describe("halftone robin", () => {
  it("decodes every dot into a valid ink and cell", () => {
    for (const data of [ROBIN_FINE, ROBIN_COARSE]) {
      const groups = inks(data);
      const all = groups.flatMap((g) => g.dots);
      expect(all.length).toBe(data.dots.split(";").length);
      for (const d of all) {
        expect(d.x).toBeGreaterThanOrEqual(0);
        expect(d.x).toBeLessThanOrEqual(data.cols + 1);
        expect(d.r).toBeGreaterThan(0);
        expect(d.r).toBeLessThanOrEqual(0.6);
      }
      for (const g of groups) expect(g.color).toMatch(/^#[0-9a-f]{6}$/);
    }
  });

  it("keeps the robin's orange breast", () => {
    const warm = inks(ROBIN_FINE).filter(({ color }) => {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
      return r > 150 && r > g + 40 && g > b;
    });
    expect(warm.reduce((n, g) => n + g.dots.length, 0)).toBeGreaterThan(150);
  });
});
