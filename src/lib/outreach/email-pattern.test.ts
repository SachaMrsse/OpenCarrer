import { describe, expect, it } from "vitest";
import { applyPattern, companyPattern, detectPattern } from "./email-pattern";

describe("email patterns", () => {
  it("detects the format of a known address", () => {
    expect(detectPattern("bradley.lafond@fundora.fr", "Bradley Lafond")).toBe("{first}.{last}");
    expect(detectPattern("blafond@fundora.fr", "Bradley Lafond")).toBe("{f}{last}");
    expect(detectPattern("jeanmarc.dupont@x.fr", "Jean-Marc Dupont")).toBe("{first}.{last}");
    expect(detectPattern("contact@x.fr", "Jean Dupont")).toBeNull();
    expect(detectPattern("zz@x.fr", "Jean Dupont")).toBeNull();
  });
  it("applies it to a colleague, accents and apostrophes removed", () => {
    expect(applyPattern("{first}.{last}", "Hélène D'Arc", "Fundora.fr")).toBe("helene.darc@fundora.fr");
    expect(applyPattern("{f}{last}", "Loïc Melane", "fundora.fr")).toBe("lmelane@fundora.fr");
    expect(applyPattern("{first}.{last}", "Cher", "x.fr")).toBeNull();
  });
  it("keeps the most common format of the domain", () => {
    const p = companyPattern(
      [
        { email: "a.b@x.fr", fullName: "Anne Bo" },
        { email: "anne.bo@x.fr", fullName: "Anne Bo" },
        { email: "paul.ma@x.fr", fullName: "Paul Ma" },
        { email: "paul.ma@other.fr", fullName: "Paul Ma" },
      ],
      "x.fr",
    );
    expect(p).toEqual({ pattern: "{first}.{last}", seen: 2 });
  });
});
