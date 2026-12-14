import "server-only";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { followUpDate } from "@/lib/outreach/targets";
import type { Status } from "@/lib/stats/funnel";
import { laneOf } from "@/lib/stats/pipeline";
import { isSendable, spontaneousTargets } from "./companies";

/** What to do now, across offers and spontaneous applications, whatever the dashboard period. */
export async function todayActions(userId: string, now: Date) {
  const [apps, targets] = await Promise.all([
    db
      .select({
        kind: schema.applications.kind,
        status: schema.applications.status,
        appliedAt: schema.applications.appliedAt,
      })
      .from(schema.applications)
      .where(and(eq(schema.applications.userId, userId), eq(schema.applications.isDemo, false))),
    spontaneousTargets(userId),
  ]);
  const lane = (s: string) => laneOf(s as Status);
  return {
    talks: apps.filter((a) => lane(a.status) === "talks").length,
    offers: apps.filter((a) => lane(a.status) === "offers").length,
    followUps: apps.filter((a) => {
      const due = a.kind === "spontaneous" ? followUpDate(a.status as Status, a.appliedAt) : null;
      return due !== null && due <= now;
    }).length,
    readyToSend: targets.filter(isSendable).length,
    toApply: apps.filter((a) => a.kind === "job" && lane(a.status) === "todo").length,
  };
}
