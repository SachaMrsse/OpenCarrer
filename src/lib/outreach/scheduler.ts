import "server-only";
import { and, asc, eq, lte } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { sendOutreachDraft } from "./email";

const { emailDrafts } = schema;
const TICK_MS = 60_000;

/**
 * Sends the scheduled emails whose time has come, one by one. Runs inside Robin's server: if
 * the computer sleeps at 8:00, the mail leaves when it wakes up. A failure puts the email back
 * in the drafts with the reason, it is never retried in a loop.
 */
async function sendDueEmails(now = new Date()) {
  const due = await db
    .select({ id: emailDrafts.id, userId: emailDrafts.userId })
    .from(emailDrafts)
    .where(and(eq(emailDrafts.status, "scheduled"), lte(emailDrafts.scheduledAt, now)))
    .orderBy(asc(emailDrafts.scheduledAt))
    .limit(3);
  for (const d of due) {
    try {
      await sendOutreachDraft(d.userId, d.id);
    } catch (err) {
      await db
        .update(emailDrafts)
        .set({ status: "draft", scheduledAt: null, lastError: err instanceof Error ? err.message : String(err) })
        .where(and(eq(emailDrafts.id, d.id), eq(emailDrafts.status, "scheduled")));
      console.error("[scheduler] not sent", d.id, err);
    }
  }
  return due.length;
}

/** Starts the minute ticker once per server process (hot reloads included). */
export function startScheduler() {
  const g = globalThis as { __robinScheduler?: ReturnType<typeof setInterval> };
  if (g.__robinScheduler) return;
  let busy = false;
  g.__robinScheduler = setInterval(() => {
    if (busy) return;
    busy = true;
    sendDueEmails()
      .catch((err) => console.error("[scheduler]", err))
      .finally(() => (busy = false));
  }, TICK_MS);
}
