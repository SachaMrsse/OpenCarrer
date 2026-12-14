import { describe, expect, it } from "vitest";
import { parsePersonHit } from "./linkedin";

describe("parsePersonHit", () => {
  it("reads name and headline from a LinkedIn result that names the company", () => {
    const p = parsePersonHit(
      {
        title: "Marie Dupont - Talent Acquisition Manager - Qonto | LinkedIn",
        url: "https://fr.linkedin.com/in/marie-dupont?trk=x",
      },
      "Qonto",
    );
    expect(p).toMatchObject({ firstName: "Marie", lastName: "Dupont", headline: "Talent Acquisition Manager - Qonto" });
    expect(p?.linkedinUrl).toBe("https://fr.linkedin.com/in/marie-dupont");
  });
  it("ignores other sites and other companies", () => {
    expect(
      parsePersonHit({ title: "Marie Dupont - Recruiter - Alan", url: "https://linkedin.com/in/md" }, "Qonto"),
    ).toBeNull();
    expect(parsePersonHit({ title: "Qonto careers", url: "https://qonto.com/careers" }, "Qonto")).toBeNull();
  });
});
