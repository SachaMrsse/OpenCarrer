import { describe, expect, it } from "vitest";
import { bestSendTime } from "./send-time";

const paris = (iso: string) => new Date(`${iso}+01:00`); // December: Paris is UTC+1
const fmt = (d: Date, tz = "Europe/Paris") =>
  new Intl.DateTimeFormat("fr-FR", { timeZone: tz, weekday: "short", hour: "2-digit", minute: "2-digit" }).format(d);

describe("bestSendTime", () => {
  it("Monday goes to Tuesday 8:00", () => {
    expect(fmt(bestSendTime(paris("2026-12-21T11:00:00"), "Europe/Paris"))).toBe("mar. 08:00");
  });
  it("Thursday after 10:00 goes to Friday 16:30", () => {
    expect(fmt(bestSendTime(paris("2026-12-24T14:00:00"), "Europe/Paris"))).toBe("ven. 16:30");
  });
  it("inside a window, sends soon; the next ones are spaced", () => {
    const now = paris("2026-12-23T08:10:00");
    const first = bestSendTime(now, "Europe/Paris");
    expect(fmt(first)).toBe("mer. 08:12");
    expect(fmt(bestSendTime(now, "Europe/Paris", [first]))).toBe("mer. 08:16");
  });
  it("weekend skips Monday", () => {
    expect(fmt(bestSendTime(paris("2026-12-19T10:00:00"), "Europe/Paris"))).toBe("mar. 08:00");
  });
  it("uses the company's own time zone", () => {
    expect(fmt(bestSendTime(paris("2026-12-21T11:00:00"), "Pacific/Auckland"), "Pacific/Auckland")).toBe("mar. 08:00");
  });
});
