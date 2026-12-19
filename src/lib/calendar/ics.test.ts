import { describe, expect, it } from "vitest";
import { buildIcs, eventTitle, icsText, parseWhen } from "./ics";

describe("ics", () => {
  it("escapes text", () => {
    expect(icsText("a, b; c\nd")).toBe("a\\, b\\; c\\nd");
  });

  it("writes an all-day event for 'come back in December'", () => {
    const ics = buildIcs(
      { uid: "app-1@robin", title: "Reprendre contact Qonto", start: new Date(2026, 11, 1), allDay: true },
      new Date(Date.UTC(2026, 10, 2, 10)),
    );
    expect(ics).toContain("DTSTART;VALUE=DATE:20261201");
    expect(ics).toContain("DTEND;VALUE=DATE:20261202");
    expect(ics).toContain("UID:app-1@robin");
    expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
  });

  it("writes a timed call with a reminder before", () => {
    const ics = buildIcs({
      uid: "x",
      title: eventTitle("call", "Qonto", "Tim Parker"),
      start: new Date(Date.UTC(2027, 0, 12, 13, 30)),
      allDay: false,
      durationMin: 30,
    });
    expect(ics).toContain("DTSTART:20270112T133000Z");
    expect(ics).toContain("DTEND:20270112T140000Z");
    expect(ics).toContain("SUMMARY:🐦 Appel Qonto (Tim Parker)");
    expect(ics).toContain("TRIGGER:-PT15M");
  });

  it("folds long lines", () => {
    const ics = buildIcs({ uid: "x", title: "T", start: new Date(2027, 0, 1), allDay: true, notes: "n".repeat(200) });
    for (const line of ics.split("\r\n")) expect(line.length).toBeLessThanOrEqual(75);
  });
});

describe("parseWhen", () => {
  it("reads a day or a day and time", () => {
    expect(parseWhen("2026-12-01")).toEqual({ start: new Date(2026, 11, 1), allDay: true });
    expect(parseWhen("2027-01-12T14:30")).toEqual({ start: new Date(2027, 0, 12, 14, 30), allDay: false });
  });
  it("refuses nonsense", () => {
    expect(parseWhen("2026-02-31")).toBeNull();
    expect(parseWhen("demain")).toBeNull();
  });
});
