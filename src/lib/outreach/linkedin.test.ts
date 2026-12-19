import { describe, expect, it } from "vitest";
import { parsePersonHit } from "./linkedin";

describe("parsePersonHit", () => {
  it("reads name and headline from a LinkedIn result that names the company", () => {
    const p = parsePersonHit(
      {
        title: "Marie Dupont - Talent Acquisition Manager - Qonto | LinkedIn",
        url: "https://fr.linkedin.com/in/marie-dupont?trk=x",
      },
      "Qonto",
    );
    expect(p).toMatchObject({ firstName: "Marie", lastName: "Dupont", headline: "Talent Acquisition Manager - Qonto" });
    expect(p?.linkedinUrl).toBe("https://fr.linkedin.com/in/marie-dupont");
  });
  it("ignores other sites and other companies", () => {
    expect(
      parsePersonHit({ title: "Marie Dupont - Recruiter - Alan", url: "https://linkedin.com/in/md" }, "Qonto"),
    ).toBeNull();
    expect(parsePersonHit({ title: "Qonto careers", url: "https://qonto.com/careers" }, "Qonto")).toBeNull();
  });

  it("reads the headline from the text when the title is only the name (newer Exa results)", () => {
    const p = parsePersonHit(
      {
        title: "Terence Mahier",
        url: "https://linkedin.com/in/terence-mahier-65b584b1",
        text: "# Terence Mahier  Co-founder @ VirtualBrain - AI for Consulting  Paris, Île-de-France, France (FR)  500 connections",
      },
      "VirtualBrain",
    );
    expect(p?.headline).toBe("Co-founder @ VirtualBrain - AI for Consulting");
    expect(p?.lastName).toBe("Mahier");
  });

  it("matches a company written with a space", () => {
    const p = parsePersonHit(
      {
        title: "Ignacio Moreno",
        url: "https://linkedin.com/in/im",
        text: "# Ignacio Moreno  Talent Acquisition @Virtual Brain  Paris",
      },
      "VirtualBrain",
    );
    expect(p?.headline).toBe("Talent Acquisition @Virtual Brain");
  });
});

import { mentionsCompany } from "./linkedin";

describe("mentionsCompany", () => {
  it("accepts a real mention", () => {
    expect(mentionsCompany("Recruiting Manager at Pushpay", "Pushpay", "Ebony H.")).toBe(true);
    expect(mentionsCompany("Head of People @ Ideally | Board Advisor", "Ideally", "Jenae Turner")).toBe(true);
    expect(mentionsCompany("CEO & Founder at PageProof® | Empowering", "PageProof®", "Gemma Rann")).toBe(true);
    expect(mentionsCompany("Co-founder @ Virtual Brain", "VirtualBrain", "Terence Mahier")).toBe(true);
  });
  it("ignores the person's own name", () => {
    expect(mentionsCompany("Nitin Kindo Regional HR Manager | ICICI", "Kindo", "Nitin Kindo")).toBe(false);
    expect(mentionsCompany("Joyous Abiodun Human Resources Manager at Beta Bridges", "Joyous", "Joyous Abiodun")).toBe(
      false,
    );
  });
  it("rejects another company with the same start", () => {
    expect(mentionsCompany("Senior Recruiter at ZippLegal", "Zipp", "Lisa Ly")).toBe(false);
    expect(mentionsCompany("Fondateur & CEO chez Orah Conseil", "Orah", "Lisette Guivi")).toBe(false);
    expect(mentionsCompany("Founder, Chairman & CEO presso Zato SpA", "Zato", "Valerio Zanaglio")).toBe(false);
  });
});

describe("mentionsCompany, same company with a suffix", () => {
  it("keeps branches and usual suffixes", () => {
    expect(mentionsCompany("Partner @ XAnge Venture & Growth", "XAnge", "Nadja B")).toBe(true);
    expect(mentionsCompany("Co-CEO and cofounder @Giskard AI", "Giskard", "Jean-Marie J")).toBe(true);
    expect(mentionsCompany("Founder & Managing Partner at Oaklins France", "Oaklins", "Eric F")).toBe(true);
    expect(mentionsCompany("Managing Director at TaxLab Kft.", "TaxLab", "András L")).toBe(false);
  });
});
