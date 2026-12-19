import { describe, expect, it } from "vitest";
import {
  composeEmail,
  DEFAULT_SETTINGS,
  firstName,
  parseHook,
  applicationSubject,
  pickLanguage,
  render,
} from "./template";

describe("outreach template", () => {
  it("fills placeholders and tidies empty ones", () => {
    expect(render("Bonjour {{prenom}},\n\n{{accroche}}\n\nSuite", { prenom: "", accroche: "" })).toBe(
      "Bonjour,\n\nSuite",
    );
    expect(render("Bonjour {{prenom}}, chez {{entreprise}}", { prenom: "Marie", entreprise: "Qonto" })).toBe(
      "Bonjour Marie, chez Qonto",
    );
    expect(render("Pour en parler ?", {})).toBe("Pour en parler ?");
  });
  it("adds the signature and keeps the subject on one line", () => {
    const e = composeEmail(DEFAULT_SETTINGS.fr, {
      objet: "Votre levée\nde fonds",
      prenom: "Marie",
      accroche: "A.",
      presentation: "B.",
    });
    expect(e.subject).toBe("Votre levée de fonds");
    expect(e.body.endsWith("Bien cordialement,")).toBe(true);
  });
  it("picks the language and the first name", () => {
    expect(pickLanguage("France")).toBe("fr");
    expect(pickLanguage("Germany")).toBe("en");
    expect(pickLanguage(null)).toBe("fr");
    expect(firstName("marie-claire Dupont")).toBe("Marie-claire");
    expect(firstName("contact@aquiti.fr")).toBe("");
  });
  it("reads the AI hook and drops long dashes", () => {
    expect(
      parseHook('ok {"objet": "Après la Série B", "accroche": "Vous ouvrez Paris — bravo.", "interet": "Le produit."}'),
    ).toEqual({
      objet: "Après la Série B",
      accroche: "Vous ouvrez Paris, bravo.",
      interet: "Le produit.",
      domaine: "",
    });
    expect(parseHook("rien")).toEqual({ objet: "", accroche: "", interet: "" });
  });
  it("builds the subject recruiters expect", () => {
    expect(applicationSubject("fr", { type: "stage", field: "Venture capital", name: "Jane Doe" })).toBe(
      "Candidature spontanée | Stage Venture capital | Jane Doe",
    );
    expect(applicationSubject("en", { type: "stage", field: "Go-to-Market", name: "Jane" })).toBe(
      "Spontaneous application | Internship Go-to-Market | Jane",
    );
  });
  it("puts what the user is looking for at the end", () => {
    const { body } = composeEmail(DEFAULT_SETTINGS.fr, {
      prenom: "Tim",
      accroche: "Votre levée m'a marqué.",
      interet: "",
      presentation: "Je suis Jane.",
      recherche: "un stage de 6 mois",
    });
    expect(body).toContain("Votre levée m'a marqué.\n\nJe suis Jane.");
    expect(body).toContain("Je recherche actuellement un stage de 6 mois.");
  });
});

describe("firstName from stored names", () => {
  it("ignores address parts stored as names", () => {
    expect(firstName("rh")).toBe("");
    expect(firstName("jean.dupont")).toBe("");
    expect(firstName("Jean Dupont")).toBe("Jean");
  });
});
