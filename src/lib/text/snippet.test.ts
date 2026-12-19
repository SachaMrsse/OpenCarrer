import { describe, expect, it } from "vitest";
import { cleanSnippet } from "./snippet";

describe("cleanSnippet", () => {
  it("drops the markdown title and the repeated name", () => {
    expect(cleanSnippet("# AEGIS AEGIS is a Investment Management company.", "AEGIS")).toBe(
      "AEGIS is a Investment Management company.",
    );
  });
  it("keeps a normal sentence", () => {
    expect(cleanSnippet("Mistral builds open models.", "Mistral AI")).toBe("Mistral builds open models.");
  });
});
