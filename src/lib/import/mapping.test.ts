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
