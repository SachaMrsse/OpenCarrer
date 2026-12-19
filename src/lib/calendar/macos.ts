import "server-only";
import { execFile } from "node:child_process";
import type { FollowUpEvent } from "./ics";

// Writes follow-ups straight into the Calendar app of the Mac Robin runs on (iCloud, Google or
// Exchange calendars synced there all work). The first time, macOS asks to allow Robin's
// terminal to control Calendar. Elsewhere (Linux, Docker), the .ics download is the way.

const canUseMacCalendar = () => process.platform === "darwin" && process.env.ROBIN_MAC_CALENDAR !== "off";

/** Only the instance owner writes into this Mac's Calendar; other accounts use the .ics file. */
export async function macCalendarFor(userId: string) {
  if (!canUseMacCalendar()) return false;
  const { getOwnerId } = await import("@/lib/auth/owner");
  return userId === (await getOwnerId());
}

// JavaScript for Automation. Arguments come through argv, never pasted into the script.
const SCRIPT = `
function run(argv) {
  const [calName, title, startMs, endMs, allDay, notes, oldUid] = argv;
  const Cal = Application("Calendar");
  let cal = Cal.calendars.whose({ name: calName })();
  if (cal.length === 0) {
    Cal.calendars.push(Cal.Calendar({ name: calName }));
    cal = Cal.calendars.whose({ name: calName })();
  }
  const c = cal[0];
  if (oldUid) {
    const old = c.events.whose({ uid: oldUid })();
    for (const e of old) Cal.delete(e);
  }
  if (title === "") return "";
  const ev = Cal.Event({
    summary: title,
    startDate: new Date(Number(startMs)),
    endDate: new Date(Number(endMs)),
    alldayEvent: allDay === "1",
    description: notes,
  });
  // Calendar sometimes saves the event and still throws "No calendar has been set" (-10025).
  // So never trust push(): look the event up afterwards and only fail if it is really missing.
  const start = Number(startMs);
  const same = () => c.events.whose({ summary: title })().filter((e) => e.startDate().getTime() === start);
  const before = new Set(same().map((e) => e.uid()));
  try {
    c.events.push(ev);
    return ev.uid();
  } catch (pushError) {
    // Only an event that did not exist before the push can be ours.
    const fresh = same().filter((e) => !before.has(e.uid()));
    if (fresh.length > 0) return fresh[fresh.length - 1].uid();
    throw pushError;
  }
}`;

function osascript(args: string[]): Promise<string> {
  return new Promise((resolve, reject) => {
    execFile("osascript", ["-l", "JavaScript", "-e", SCRIPT, ...args], { timeout: 20_000 }, (err, stdout, stderr) => {
      if (err) {
        const msg = `${stderr || err.message}`;
        reject(
          new Error(
            /-1743|not allowed|autoris/i.test(msg)
              ? "macOS bloque l'accès au Calendrier : Réglages Système > Confidentialité > Automatisation, autorise ton terminal pour Calendrier."
              : `Calendrier : ${msg.trim().slice(0, 200)}`,
          ),
        );
      } else resolve(stdout.trim());
    });
  });
}

/** Adds (or moves) the event in the Mac's Calendar app. Returns the event's id there. */
export async function putMacEvent(calendarName: string, e: FollowUpEvent, oldUid?: string | null): Promise<string> {
  const end = e.allDay
    ? new Date(e.start.getFullYear(), e.start.getMonth(), e.start.getDate() + 1)
    : new Date(e.start.getTime() + (e.durationMin ?? 30) * 60_000);
  return osascript([
    calendarName,
    e.title,
    String(e.start.getTime()),
    String(end.getTime()),
    e.allDay ? "1" : "0",
    [e.notes, e.url].filter(Boolean).join("\n\n"),
    oldUid ?? "",
  ]);
}

/** Removes the event (the follow-up date was cleared). */
export async function deleteMacEvent(calendarName: string, uid: string): Promise<void> {
  await osascript([calendarName, "", "0", "0", "0", "", uid]);
}
