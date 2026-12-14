import { describe, expect, it } from "vitest";
import { composeEmail, DEFAULT_SETTINGS, firstName, parseHook, pickLanguage, render } from "./template";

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
    expect(parseHook('ok {"objet": "Après la Série B", "accroche": "Vous ouvrez Paris — bravo."}')).toEqual({
      objet: "Après la Série B",
      accroche: "Vous ouvrez Paris, bravo.",
    });
    expect(parseHook("rien")).toEqual({ objet: "", accroche: "" });
  });
});

describe("firstName from stored names", () => {
  it("ignores address parts stored as names", () => {
    expect(firstName("rh")).toBe("");
    expect(firstName("jean.dupont")).toBe("");
    expect(firstName("Jean Dupont")).toBe("Jean");
  });
});
