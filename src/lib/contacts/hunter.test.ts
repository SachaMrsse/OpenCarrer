import { describe, expect, it } from "vitest";
import { emailStatusFromHunter, emailStatusFromVerifier } from "./hunter";

describe("Hunter email status mapping", () => {
  it("only marks an address verified when Hunter verified it as valid", () => {
    expect(emailStatusFromHunter({ provenance: "found", verification: { date: "2026-01-01", status: "valid" } })).toBe(
      "verified",
    );
    expect(emailStatusFromHunter({ provenance: "found", verification: { date: null, status: "accept_all" } })).toBe(
      "found",
    );
    expect(emailStatusFromHunter({ provenance: "inferred", verification: null })).toBe("guessed");
    expect(emailStatusFromHunter({ provenance: "found", verification: { date: null, status: "invalid" } })).toBe(
      "invalid",
    );
  });

  it("never upgrades a risky verification to verified", () => {
    expect(emailStatusFromVerifier("accept_all", "guessed")).toBe("guessed");
    expect(emailStatusFromVerifier("unknown", "verified")).toBe("found");
    expect(emailStatusFromVerifier("valid", "guessed")).toBe("verified");
  });
});
