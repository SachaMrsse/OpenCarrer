import { describe, expect, it } from "vitest";
import { resumeLanguage } from "./resume-language";

describe("resumeLanguage", () => {
  it("reads the language from the file name", () => {
    expect(resumeLanguage("resume_sacha-mairesse_spontanee-fr_intern-27.pdf")).toBe("fr");
    expect(resumeLanguage("resume_sacha-mairesse_spontaneous-en_intern-27.pdf")).toBe("en");
    expect(resumeLanguage("cv.pdf")).toBeNull();
    expect(resumeLanguage("french-cv.pdf")).toBeNull();
  });
});
