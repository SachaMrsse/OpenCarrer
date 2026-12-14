import { describe, expect, it } from "vitest";
import {
  classifyRows,
  companyDomainFromEmail,
  detectColumns,
  normalizeDomain,
  normalizeLinkedin,
  toImportRows,
} from "./mapping";

describe("detectColumns", () => {
  it("maps French headers, accents and case included", () => {
    const m = detectColumns(["Prénom", "Nom", "E-mail", "Société", "Poste", "Profil LinkedIn"]);
    expect(m).toEqual({ firstName: 0, lastName: 1, email: 2, company: 3, title: 4, linkedinUrl: 5 });
  });

  it("reads 'Contact Email' as the email and 'Company website' as the website", () => {
    expect(detectColumns(["Contact Email", "Entreprise", "Company website"])).toEqual({
      email: 0,
      company: 1,
      website: 2,
    });
    expect(detectColumns(["E-mail du contact"]).email).toBe(0);
  });

  it("does not confuse 'Nom complet' with 'Nom'", () => {
    const m = detectColumns(["Nom complet", "Email"]);
    expect(m.fullName).toBe(0);
    expect(m.lastName).toBeUndefined();
  });
});

describe("normalizers", () => {
  it("extracts domains from URLs and emails", () => {
    expect(normalizeDomain("https://www.Mistral.ai/careers")).toBe("mistral.ai");
    expect(normalizeDomain("jane@datavera.io")).toBe("datavera.io");
    expect(normalizeDomain("not a domain")).toBeNull();
  });

  it("ignores personal mailbox domains for the company", () => {
    expect(companyDomainFromEmail("jane@gmail.com")).toBeNull();
    expect(companyDomainFromEmail("jane@acme.fr")).toBe("acme.fr");
  });

  it("canonicalizes LinkedIn profile URLs", () => {
    expect(normalizeLinkedin("linkedin.com/in/Jane-Doe/?trk=x")).toBe("https://www.linkedin.com/in/jane-doe");
  });
});

describe("toImportRows + classifyRows", () => {
  const mapping = { firstName: 0, lastName: 1, email: 2, company: 3 };
  const rows = toImportRows(
    [
      ["Jane", "Doe", "JANE@acme.fr", "Acme"],
      ["John", "Smith", "", "Globex"],
      ["Jane", "Doe", "jane@acme.fr", "Acme"],
      ["", "", "", ""],
      ["Ana", "Lopez", "ana@known.io", "Known"],
    ],
    mapping,
  );

  it("builds names, lowercases emails and infers the company domain", () => {
    expect(rows[0]).toMatchObject({ fullName: "Jane Doe", email: "jane@acme.fr", companyDomain: "acme.fr", line: 2 });
  });

  it("flags duplicates within the file and against known data, and empty rows", () => {
    const verdicts = classifyRows(rows, {
      emails: new Set(["ana@known.io"]),
      linkedins: new Set(),
      nameCompany: new Set(),
    });
    expect(verdicts.map((v) => v.status)).toEqual(["new", "new", "duplicate", "invalid", "duplicate"]);
  });
});

describe("spontaneous target lists", () => {
  const known = { emails: new Set<string>(), linkedins: new Set<string>(), nameCompany: new Set<string>() };

  it("maps a prospecting sheet (Décideur, Rôle, Mail, Ville, Secteur)", () => {
    const m = detectColumns(["Entreprise", "Secteur", "Ville", "Décideur", "Rôle", "Mail", "Fiabilité du mail"]);
    expect(m).toMatchObject({ company: 0, sector: 1, location: 2, fullName: 3, title: 4, email: 5 });
  });

  it("accepts company-only rows only in company mode, and dedupes companies", () => {
    const rows = toImportRows(
      [
        ["Kyutai", "", "kyutai.org"],
        ["Kyutai", "", ""],
        ["Mistral AI", "", ""],
      ],
      { company: 0, fullName: 1, website: 2 },
    );
    expect(classifyRows(rows, known).map((v) => v.status)).toEqual(["invalid", "invalid", "invalid"]);
    const v = classifyRows(rows, { ...known, companies: new Set(["mistral ai"]) }, { companyOnly: true });
    expect(v.map((x) => x.status)).toEqual(["new", "duplicate", "duplicate"]);
  });
});

describe("isPlaceholder", () => {
  it("treats to-do notes as empty cells", async () => {
    const { isPlaceholder } = await import("./mapping");
    for (const v of ["À identifier", "a trouver", "?", "-", "n/a", "N/A", "TBD"]) expect(isPlaceholder(v)).toBe(true);
    for (const v of ["Bradley Lafond", "Antoine Michon", "Paris"]) expect(isPlaceholder(v)).toBe(false);
  });
});
