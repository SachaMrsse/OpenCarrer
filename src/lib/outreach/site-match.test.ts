import { describe, expect, it } from "vitest";

describe("siteMatches", () => {
  it("accepts the company's own domain and rejects news sites", async () => {
    const { siteMatches } = await import("./site-match");
    expect(siteMatches("Mistral AI", "mistral.ai")).toBe(true);
    expect(siteMatches("Kyutai", "kyutai.org")).toBe(true);
    expect(siteMatches("Blueprint Partners", "blueprint.pe")).toBe(true);
    expect(siteMatches("Kyutai", "lesechos.fr")).toBe(false);
    expect(siteMatches("H Company", "techcrunch.com")).toBe(false);
  });
});

describe("siteMatches, hard cases", () => {
  it("rejects directories and two-letter subdomains", async () => {
    const { siteMatches } = await import("./site-match");
    expect(siteMatches("Frichti", "fr.linkedin.com")).toBe(false);
    expect(siteMatches("Mistral AI", "ai.meta.com")).toBe(false);
    expect(siteMatches("Mistral AI", "mistral.ai")).toBe(true);
    expect(siteMatches("Qonto", "qonto.com")).toBe(true);
    expect(siteMatches("Kyutai", "en.wikipedia.org")).toBe(false);
  });
});
