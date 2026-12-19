import { describe, expect, it } from "vitest";
import { hunterCredits, matchesTargets, peopleQuery, planEmailLookup } from "./lookup-plan";

const base = { hasPattern: false, hasDomain: true, isCore: true, hunterConnected: true, hunterLeft: 10 };

describe("planEmailLookup", () => {
  it("uses the known format first, even for a core company", () => {
    expect(planEmailLookup({ ...base, hasPattern: true }).step).toBe("pattern");
  });
  it("pays Hunter only for a core company with credits left", () => {
    expect(planEmailLookup(base).step).toBe("hunter");
    expect(planEmailLookup({ ...base, isCore: false }).step).toBe("wait");
    expect(planEmailLookup({ ...base, hunterLeft: 0 }).step).toBe("wait");
    expect(planEmailLookup({ ...base, hunterConnected: false }).step).toBe("wait");
  });
  it("needs the domain for anything", () => {
    expect(planEmailLookup({ ...base, hasDomain: false, hasPattern: true }).step).toBe("wait");
  });
  it("trusts Hunter when the quota is unknown", () => {
    expect(planEmailLookup({ ...base, hunterLeft: null }).step).toBe("hunter");
  });
});

describe("people search", () => {
  it("asks for both kinds by default", () => {
    expect(peopleQuery("Qonto", [])).toContain("talent acquisition");
    expect(peopleQuery("Qonto", [])).toContain("partner");
    expect(peopleQuery("Qonto", ["talent"])).not.toContain("partner");
  });
  it("keeps partners only when asked", () => {
    expect(matchesTargets("Talent Acquisition", 0, ["talent"])).toBe(true);
    expect(matchesTargets("Partner", 3, ["talent"])).toBe(false);
    expect(matchesTargets("Partner", 3, ["talent", "partners"])).toBe(true);
    expect(matchesTargets("Investment Associate at Breega", 4, ["investment"])).toBe(true);
    expect(matchesTargets("Head of Marketing", 4, ["leads"])).toBe(true);
    expect(matchesTargets("Software Engineer", 4, ["talent", "partners", "investment", "leads"])).toBe(false);
  });
});

describe("hunterCredits", () => {
  it("prefers the credits counter of newer plans", () => {
    expect(
      hunterCredits({
        requests: { searches: { used: 3, available: 25 }, credits: { used: 12, available: 50 } },
      }),
    ).toEqual({ used: 12, available: 50, left: 38 });
  });
});
