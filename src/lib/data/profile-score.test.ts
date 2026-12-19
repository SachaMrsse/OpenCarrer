import { describe, expect, it } from "vitest";
import { profileChecks, profileScore } from "./profile-score";

const empty = {
  headline: "",
  summary: "",
  background: "",
  phone: "",
  linkedinUrl: "",
  targetRoles: [],
  targetSectors: [],
  targetLocations: [],
  skills: [],
  languages: [],
  resumes: 0,
};

describe("profileScore", () => {
  it("is 0 for an empty profile", () => {
    expect(profileScore(profileChecks(empty))).toBe(0);
  });
  it("weighs the CV and the background most", () => {
    const withCv = profileScore(profileChecks({ ...empty, resumes: 1 }));
    const withPhone = profileScore(profileChecks({ ...empty, phone: "0612345678" }));
    expect(withCv).toBeGreaterThan(withPhone);
  });
  it("is 100 when everything is filled", () => {
    const full = {
      headline: "Étudiante en école de commerce",
      summary: "x".repeat(100),
      background: "x".repeat(400),
      phone: "0612345678",
      linkedinUrl: "https://linkedin.com/in/x",
      targetRoles: ["VC"],
      targetSectors: ["Tech"],
      targetLocations: ["Paris"],
      skills: ["SQL"],
      languages: ["Français"],
      resumes: 1,
    };
    expect(profileScore(profileChecks(full))).toBe(100);
  });
});
