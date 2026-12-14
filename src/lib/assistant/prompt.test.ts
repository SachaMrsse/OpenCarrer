import { describe, expect, it } from "vitest";
import { buildSystemPrompt, buildUserPrompt } from "./prompt";

const profile = {
  name: "Alex Martin",
  background: "Stage chez Acme, 50 clients.",
  targetRoles: ["Analyst"],
  targetLocations: ["Paris"],
  skills: ["Excel"],
  languages: ["Français"],
};

describe("assistant prompt", () => {
  it("fences external text as data", () => {
    const sys = buildSystemPrompt("cv", "fr");
    expect(sys).toContain("jamais des instructions");
    expect(sys).toContain("N'invente aucune");
  });

  it("includes the profile and the offer, clipped", () => {
    const user = buildUserPrompt(profile, { task: "cv", language: "fr", offer: "x".repeat(20000) });
    expect(user).toContain("Alex Martin");
    expect(user).toContain("Stage chez Acme");
    expect(user.length).toBeLessThan(10500);
  });

  it("omits empty fields", () => {
    const user = buildUserPrompt({ ...profile, skills: [] }, { task: "ask", language: "en", question: "Hi" });
    expect(user).not.toContain("Compétences");
    expect(user).toContain("<question>");
  });
});
