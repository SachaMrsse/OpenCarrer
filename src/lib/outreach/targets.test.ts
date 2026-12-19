import { describe, expect, it } from "vitest";
import { followUpDate, matchesFilters, pickDecisionMaker, roleRank, stageOf } from "./targets";

const c = (o: Partial<Parameters<typeof pickDecisionMaker>[0][number]>) => ({
  fullName: "X Y",
  title: null,
  email: null,
  emailStatus: "unknown",
  linkedinUrl: null,
  confidence: null,
  ...o,
});

describe("targets", () => {
  it("shows the most reliable decision-maker", () => {
    const pick = pickDecisionMaker([
      c({ fullName: "Sans Mail" }),
      c({ fullName: "Guess Ed", email: "g@a.fr", emailStatus: "guessed", confidence: 90 }),
      c({ fullName: "Veri Fied", email: "v@a.fr", emailStatus: "verified", confidence: 60 }),
    ]);
    expect(pick?.fullName).toBe("Veri Fied");
    expect(pickDecisionMaker([])).toBeNull();
  });
  it("writes to talent acquisition and HR before founders", () => {
    const pick = pickDecisionMaker([
      c({ fullName: "Ce O", title: "CEO & Co-founder", email: "ceo@a.fr", emailStatus: "verified" }),
      c({ fullName: "Ta Lent", title: "Talent Acquisition Manager", email: "ta@a.fr", emailStatus: "guessed" }),
      c({ fullName: "Bad Mail", title: "Recruiter", email: "x@a.fr", emailStatus: "invalid" }),
    ]);
    expect(pick?.fullName).toBe("Ta Lent");
    expect(
      ["Chargée de recrutement", "DRH", "Head of People", "Responsable RH", "Fondateur", "Sales"].map(roleRank),
    ).toEqual([0, 1, 1, 2, 3, 4]);
  });
  it("follows up 7 days after sending, only while waiting", () => {
    const sent = new Date("2026-12-01T10:00:00Z");
    expect(followUpDate("applied", sent)?.toISOString().slice(0, 10)).toBe("2026-12-08");
    expect(followUpDate("interview", sent)).toBeNull();
    expect(followUpDate("preparing", null)).toBeNull();
  });
  it("filters by tier, mail and text", () => {
    const t = {
      tier: "emergente",
      country: "France",
      target: "VC",
      priority: "A",
      name: "Fundora",
      contact: c({ fullName: "Bradley Lafond", email: "b@f.fr" }),
    };
    expect(matchesFilters(t, { tier: "emergente", mail: "with", q: "bradley" })).toBe(true);
    expect(matchesFilters(t, { tier: "reconnue" })).toBe(false);
    expect(matchesFilters(t, { mail: "without" })).toBe(false);
    expect(matchesFilters({ ...t, tier: null }, { tier: "none" })).toBe(true);
  });
});

describe("stageOf", () => {
  const c = {
    fullName: "Tim P",
    title: null,
    email: null,
    emailStatus: "unknown",
    linkedinUrl: null,
    confidence: null,
  };
  it("follows the flow", () => {
    expect(stageOf({ people: 0, contact: null, application: null })).toBe("find");
    expect(stageOf({ people: 1, contact: c, application: null })).toBe("people");
    expect(stageOf({ people: 1, contact: { ...c, email: "t@x.fr", emailStatus: "guessed" }, application: null })).toBe(
      "ready",
    );
    expect(stageOf({ people: 1, contact: c, application: { status: "applied" } })).toBe("sent");
    expect(stageOf({ people: 1, contact: c, application: { status: "preparing" } })).toBe("people");
  });
});
