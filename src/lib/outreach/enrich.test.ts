import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({ db: {}, schema: { companies: {}, contacts: {} } }));
vi.mock("@/lib/data/companies", () => ({}));
vi.mock("@/lib/integrations/credentials", () => ({}));
vi.mock("@/lib/integrations/registry", () => ({}));
vi.mock("@/lib/search/providers/exa", () => ({}));
vi.mock("./contacts", () => ({}));

describe("siteMatches", () => {
  it("accepts the company's own domain and rejects news sites", async () => {
    const { siteMatches } = await import("./enrich");
    expect(siteMatches("Mistral AI", "mistral.ai")).toBe(true);
    expect(siteMatches("Kyutai", "kyutai.org")).toBe(true);
    expect(siteMatches("Blueprint Partners", "blueprint.pe")).toBe(true);
    expect(siteMatches("Kyutai", "lesechos.fr")).toBe(false);
    expect(siteMatches("H Company", "techcrunch.com")).toBe(false);
  });
});

describe("siteMatches, hard cases", () => {
  it("rejects directories and two-letter subdomains", async () => {
    const { siteMatches } = await import("./enrich");
    expect(siteMatches("Frichti", "fr.linkedin.com")).toBe(false);
    expect(siteMatches("Mistral AI", "ai.meta.com")).toBe(false);
    expect(siteMatches("Mistral AI", "mistral.ai")).toBe(true);
    expect(siteMatches("Qonto", "qonto.com")).toBe(true);
    expect(siteMatches("Kyutai", "en.wikipedia.org")).toBe(false);
  });
});
