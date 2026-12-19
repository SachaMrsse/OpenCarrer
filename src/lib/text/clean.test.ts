import { describe, expect, it } from "vitest";
import { cleanAiText, intelLines } from "./clean";

describe("cleanAiText", () => {
  it("removes markdown and em dashes", () => {
    expect(cleanAiText("- **Stage / size:** big — really *big*")).toBe("Stage / size: big, really big");
  });
});

describe("intelLines", () => {
  it("splits labels from text", () => {
    expect(intelLines("- **Ce qu'ils font :** du logiciel\n- **Taille :** 200 personnes")).toEqual([
      { label: "Ce qu'ils font", text: "du logiciel" },
      { label: "Taille", text: "200 personnes" },
    ]);
  });
});
