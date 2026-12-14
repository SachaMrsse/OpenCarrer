import { describe, expect, it } from "vitest";
import { countryFromLocation, emailStatusFromText, parsePriority, tierFromText } from "./tiers";

describe("tiers", () => {
  it("reads the tier from a tab name", () => {
    expect(tierFromText("Spontanées émergentes")).toBe("emergente");
    expect(tierFromText("Spontanées reconnues")).toBe("reconnue");
    expect(tierFromText("Spontanées très connues")).toBe("tres_connue");
    expect(tierFromText("Spontanées tech et labs")).toBe("tech_labs");
    expect(tierFromText("Export agents")).toBeNull();
    // Whole words only.
    expect(tierFromText("Fintech Paris")).toBeNull();
    expect(tierFromText("Collaborateurs")).toBeNull();
    expect(tierFromText("Biotech")).toBeNull();
  });
  it("maps reliability words to statuses, never to verified by accident", () => {
    expect(emailStatusFromText("Probable")).toBe("guessed");
    expect(emailStatusFromText("Publié")).toBe("found");
    expect(emailStatusFromText("Format seul")).toBe("guessed");
    expect(emailStatusFromText("Vérifié")).toBe("verified");
    expect(emailStatusFromText("Oui")).toBeNull();
    expect(emailStatusFromText("Non vérifié")).toBeNull();
    expect(emailStatusFromText("Non valide")).toBeNull();
    expect(emailStatusFromText("invalid")).toBeNull();
  });
  it("infers France only for French places", () => {
    expect(countryFromLocation("Paris 2e")).toBe("France");
    expect(countryFromLocation("Neuilly-sur-Seine")).toBe("France");
    expect(countryFromLocation("Auckland")).toBeNull();
  });
});

describe("parsePriority", () => {
  it("reads letters, numbers and words", () => {
    expect(["A", "Priorité A", "P1", "1", "Haute", "High"].map(parsePriority)).toEqual(["A", "A", "A", "A", "A", "A"]);
    expect(["Moyenne", "medium", "2"].map(parsePriority)).toEqual(["B", "B", "B"]);
    expect(["Basse", "low", "C"].map(parsePriority)).toEqual(["C", "C", "C"]);
    expect(parsePriority("Urgent ?")).toBeNull();
  });
});
