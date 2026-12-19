import { describe, expect, it } from "vitest";
import { contactLine, searchSentence } from "./search";

describe("searchSentence", () => {
  it("writes the chosen detail in each language", () => {
    const p = { type: "stage", detail: "fin_etudes", duration: "6 mois", start: "2027-03" };
    expect(searchSentence(p)).toBe("un stage de fin d'études de 6 mois à partir de mars 2027");
    expect(searchSentence(p, "en")).toBe("an end-of-studies internship of 6 months starting March 2027");
  });
  it("builds the French sentence", () => {
    expect(searchSentence({ type: "stage", detail: "de fin d'études", duration: "6 mois", start: "2027-03" })).toBe(
      "un stage de fin d'études de 6 mois à partir de mars 2027",
    );
    expect(searchSentence({ type: "cdi", start: "2027-04" })).toBe("un CDI à partir d'avril 2027");
    expect(searchSentence({ type: "alternance", duration: "un an" })).toBe("une alternance d'un an");
  });
  it("is empty without a type", () => {
    expect(searchSentence({ detail: "x" })).toBe("");
  });
  it("speaks English", () => {
    expect(searchSentence({ type: "stage", duration: "6 months", start: "2027-03" }, "en")).toBe(
      "an internship of 6 months starting March 2027",
    );
  });
});

describe("contactLine", () => {
  it("keeps only the chosen ways, in order", () => {
    const p = {
      phone: "06 12 34 56 78 (WhatsApp)",
      phoneKind: "whatsapp",
      email: "a@b.co",
      linkedinUrl: "https://www.linkedin.com/in/x/",
      websiteUrl: "https://x.com/",
    };
    expect(contactLine(p, ["linkedin", "phone"])).toBe("06 12 34 56 78 (WhatsApp) · linkedin.com/in/x");
    expect(contactLine(p, [])).toBe("");
  });
});

import { guessSearchParts } from "./search";
describe("guessSearchParts", () => {
  it("reads the old sentence", () => {
    expect(guessSearchParts("Stage de fin d'études de 6 mois à partir du 1er mars 2027")).toEqual({
      type: "stage",
      detail: "de fin d'études",
      start: "2027-03",
      duration: "6 mois",
    });
  });
});
