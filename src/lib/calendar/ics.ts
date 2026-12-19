// A follow-up as a calendar event: an .ics file any calendar app opens. Pure, tested.

export interface FollowUpEvent {
  /** Stable id: the same application always gives the same event (re-importing updates it). */
  uid: string;
  title: string;
  start: Date;
  /** A day to come back to someone ("in December"), or a call at a precise time. */
  allDay: boolean;
  /** Minutes (timed events only). */
  durationMin?: number;
  notes?: string;
  url?: string;
}

const pad = (n: number) => String(n).padStart(2, "0");
const utc = (d: Date) =>
  `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`;
const day = (d: Date) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;

/** RFC 5545 text: backslash, semicolon, comma and line breaks escaped. */
export function icsText(s: string): string {
  return s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}

/** Lines longer than 75 octets are folded (continuation lines start with a space). */
function fold(line: string): string {
  const out: string[] = [];
  let rest = line;
  while (rest.length > 74) {
    out.push(rest.slice(0, 74));
    rest = " " + rest.slice(74);
  }
  out.push(rest);
  return out.join("\r\n");
}

export function buildIcs(e: FollowUpEvent, now = new Date()): string {
  const end = e.allDay
    ? new Date(e.start.getFullYear(), e.start.getMonth(), e.start.getDate() + 1)
    : new Date(e.start.getTime() + (e.durationMin ?? 30) * 60_000);
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Robin//Suivi//FR",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:${e.uid}`,
    `DTSTAMP:${utc(now)}`,
    e.allDay ? `DTSTART;VALUE=DATE:${day(e.start)}` : `DTSTART:${utc(e.start)}`,
    e.allDay ? `DTEND;VALUE=DATE:${day(end)}` : `DTEND:${utc(end)}`,
    `SUMMARY:${icsText(e.title)}`,
    e.notes ? `DESCRIPTION:${icsText(e.notes)}` : "",
    e.url ? `URL:${e.url}` : "",
    // A reminder the morning of (all-day) or 15 minutes before (call).
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    `DESCRIPTION:${icsText(e.title)}`,
    e.allDay ? "TRIGGER:PT9H" : "TRIGGER:-PT15M",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ].filter(Boolean);
  return lines.map(fold).join("\r\n") + "\r\n";
}

/** "Relancer Qonto" / "Appel Qonto" from the lane and the company. */
export function eventTitle(kind: "reply" | "call", company: string, who?: string | null): string {
  const base = kind === "call" ? `🐦 Appel ${company}` : `🐦 Relancer ${company}`;
  return who ? `${base} (${who})` : base;
}

/** "2026-12-01" (a day) or "2026-12-01T14:30" (a time), read in local time. Null when invalid. */
export function parseWhen(value: string): { start: Date; allDay: boolean } | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?$/.exec(value.trim());
  if (!m) return null;
  const [, y, mo, d, h, mi] = m;
  const start = new Date(+y, +mo - 1, +d, h ? +h : 0, mi ? +mi : 0);
  if (Number.isNaN(start.getTime()) || start.getMonth() !== +mo - 1) return null;
  return { start, allDay: !h };
}
