import { describe, expect, it } from "vitest";
import { companyKey, duplicateGroups } from "./company-key";

const c = (id: string, name: string, extra: Partial<{ domain: string; tier: string }> = {}) => ({
  id,
  name,
  domain: extra.domain ?? null,
  tier: extra.tier ?? null,
  isFavorite: false,
  filled: 0,
  createdAt: new Date(2026, 0, Number(id)),
});

describe("companyKey", () => {
  it("ignores case, accents, legal forms, city and country words", () => {
    expect(companyKey("Speedinvest (Paris)")).toBe(companyKey("Speedinvest"));
    expect(companyKey("Indeed France")).toBe(companyKey("indeed"));
    expect(companyKey("Société Générale SA")).toBe(companyKey("Societe Generale"));
  });
  it("keeps different companies apart", () => {
    expect(companyKey("Side")).not.toBe(companyKey("Side Capital"));
    expect(companyKey("EY")).not.toBe(companyKey("EY-Parthenon"));
    expect(companyKey("Bpifrance")).toBe("bpifrance");
  });
});

describe("duplicateGroups", () => {
  it("groups by name or by domain and keeps the categorized one", () => {
    const groups = duplicateGroups([
      c("1", "Qonto"),
      c("2", "Qonto France", { tier: "tres_connue" }),
      c("3", "Olinda", { domain: "qonto.com" }),
      c("4", "Alan"),
    ]);
    expect(groups.map((g) => g.map((x) => x.id))).toEqual([["2", "1"]]);
    const g2 = duplicateGroups([
      c("1", "Qonto", { domain: "qonto.com" }),
      c("2", "Qonto France", { tier: "x" }),
      c("3", "Olinda", { domain: "qonto.com" }),
    ]);
    expect(g2).toHaveLength(1);
    expect(g2[0].map((x) => x.id)).toEqual(["2", "1", "3"]);
  });
});

describe("companyKey location words", () => {
  it("strips a trailing country or city only", () => {
    expect(companyKey("Paris Habitat")).not.toBe(companyKey("Habitat"));
    expect(companyKey("Qonto France")).toBe(companyKey("Qonto"));
    expect(companyKey("Alan SAS")).toBe(companyKey("Alan"));
  });
});
