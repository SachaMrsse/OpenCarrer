import { describe, expect, it } from "vitest";
import { detectAppColumns, mapStatus, parseDate, toAppRows } from "./applications";

describe("application import", () => {
  it("detects French tracking columns", () => {
    const cols = detectAppColumns(["Entreprise", "Poste", "Type", "Statut", "Date d'envoi", "Lien", "Notes"]);
    expect(cols).toMatchObject({ company: 0, title: 1, kind: 2, status: 3, appliedAt: 4, sourceUrl: 5, notes: 6 });
  });

  it("maps free-text statuses", () => {
    expect(mapStatus("Envoyé")).toBe("applied");
    expect(mapStatus("Entretien technique")).toBe("technical_interview");
    expect(mapStatus("Refus")).toBe("rejected");
    expect(mapStatus("À confirmer")).toBe("to_apply");
    expect(mapStatus("")).toBe("saved");
  });

  it("parses dates and drops empty rows", () => {
    expect(parseDate("03/12/2026")?.toISOString().slice(0, 10)).toBe("2026-12-03");
    const rows = toAppRows(
      [
        ["Qonto", "Partner Success Intern", "Offre", "Envoyé", "2026-12-10", "https://x.io", ""],
        ["", "", "", "", "", "", ""],
      ],
      detectAppColumns(["Entreprise", "Poste", "Type", "Statut", "Date d'envoi", "Lien", "Notes"]),
    );
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ company: "Qonto", kind: "job", status: "applied" });
  });
});

describe("application import edge cases", () => {
  it("prefers the outcome over the stage, and reads text dates", async () => {
    const { mapStatus, parseDate } = await import("./applications");
    expect(mapStatus("Refus après entretien")).toBe("rejected");
    expect(mapStatus("Refusé après entretien technique")).toBe("rejected");
    expect(mapStatus("Entretien technique")).toBe("technical_interview");
    expect(parseDate("12 nov. 2026")?.toISOString().slice(0, 10)).toBe("2026-11-12");
    expect(parseDate("Dec 3, 2026")?.toISOString().slice(0, 10)).toBe("2026-12-03");
    expect(parseDate("31/02/2026")).toBeNull();
  });
});
