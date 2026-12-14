import { describe, expect, it } from "vitest";
import { coverText, matchesTrack, slugify } from "./tracks";

describe("tracks", () => {
  it("slugifies roles", () => {
    expect(slugify("Finance (junior)")).toBe("finance-junior");
    expect(slugify("Go-to-Market")).toBe("go-to-market");
  });
  it("matches offer titles to tracks", () => {
    expect(matchesTrack("Stage GTM - Growth Ops", "Go-to-Market")).toBe(true);
    expect(matchesTrack("Analyste VC (stage 6 mois)", "Venture capital")).toBe(true);
    expect(matchesTrack("Stage Data Analyst", "Data Analyst")).toBe(true);
    expect(matchesTrack("Stage Developer iOS", "Venture capital")).toBe(false);
    expect(matchesTrack("Stage Marketing", "Brand Manager")).toBe(false);
    expect(coverText("Finance (junior)")).toBe("Finance");
  });
});
