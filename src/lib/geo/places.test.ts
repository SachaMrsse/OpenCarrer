import { describe, expect, it } from "vitest";
import { pickPlace, profilePlaces } from "./places";

describe("profilePlaces", () => {
  it("offers the cities and the countries they are in", () => {
    const p = profilePlaces(["Paris", "Bordeaux", "Auckland"]);
    expect(p.map((x) => x.value)).toEqual(["city:Paris", "city:Bordeaux", "city:Auckland", "country:fr", "country:nz"]);
    expect(p[2].en).toBe("Auckland, New Zealand");
    expect(p[0].country).toBe("France");
  });
  it("refuses a place that is not in the profile", () => {
    expect(pickPlace(["Paris"], "city:London")).toBeNull();
    expect(pickPlace(["Paris"], "country:uk")).toBeNull();
    expect(pickPlace(["Paris"], "country:fr")?.en).toBe("France");
  });
});

import { livesElsewhere } from "./places";

describe("livesElsewhere", () => {
  it("drops a namesake abroad", () => {
    expect(livesElsewhere("Stéphanie Braine Consultante Paris, France (FR)", "Nouvelle-Zélande")).toBe(true);
    expect(livesElsewhere("Richard Hunter Director at ProjectWorks London Ltd. London", "Nouvelle-Zélande")).toBe(true);
  });
  it("keeps the right country, and unknowns", () => {
    expect(livesElsewhere("Recruiter Auckland, New Zealand (NZ)", "Nouvelle-Zélande")).toBe(false);
    expect(livesElsewhere("Recruiter at Pushpay", "Nouvelle-Zélande")).toBe(false);
    expect(livesElsewhere("Recruiter Paris", null)).toBe(false);
  });
});
