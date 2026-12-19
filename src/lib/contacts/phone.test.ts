import { describe, expect, it } from "vitest";
import { normalizePhone, phoneHref } from "./phone";

describe("normalizePhone", () => {
  it("turns French numbers to +33", () => {
    expect(normalizePhone("06 12 34 56 78")).toBe("+33612345678");
    expect(normalizePhone("07.12.34.56.78")).toBe("+33712345678");
  });
  it("keeps international numbers", () => {
    expect(normalizePhone("+44 20 7946 0958")).toBe("+442079460958");
    expect(normalizePhone("0044 20 7946 0958")).toBe("+442079460958");
  });
  it("rejects text", () => {
    expect(normalizePhone("appeler le standard")).toBeNull();
    expect(normalizePhone("")).toBeNull();
  });
});

describe("phoneHref", () => {
  it("opens WhatsApp without the +", () => {
    expect(phoneHref("06 12 34 56 78", "whatsapp")).toBe("https://wa.me/33612345678");
  });
  it("dials a mobile", () => {
    expect(phoneHref("06 12 34 56 78", "mobile")).toBe("tel:+33612345678");
  });
});
