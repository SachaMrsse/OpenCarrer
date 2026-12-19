import { describe, expect, it } from "vitest";
import { sameName } from "./names";

describe("sameName", () => {
  it("accepts accents, case and an extra middle name", () => {
    expect(sameName("Bérenger Delmas", "berenger delmas")).toBe(true);
    expect(sameName("Jean Dupont", "Jean-Marc Dupont")).toBe(true);
  });
  it("refuses another person or a first name alone", () => {
    expect(sameName("Jean Dupont", "Jean Martin")).toBe(false);
    expect(sameName("Jean", "Jean Dupont")).toBe(false);
  });
});
