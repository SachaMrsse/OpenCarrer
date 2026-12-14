import "server-only";
import { and, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import type { FunnelApplication, Status } from "@/lib/stats/funnel";

const { applications, applicationEvents, companies } = schema;

export type PeriodKey = "7d" | "30d" | "90d" | "365d" | "all";
export type KindFilter = "all" | "job" | "spontaneous";

export const PERIODS: { key: PeriodKey; label: string; days: number | null }[] = [
  { key: "7d", label: "7 jours", days: 7 },
  { key: "30d", label: "30 jours", days: 30 },
  { key: "90d", label: "90 jours", days: 90 },
  { key: "365d", label: "1 an", days: 365 },
  { key: "all", label: "Tout", days: null },
];

export interface DashboardApplication extends FunnelApplication {
  title: string;
  company: string | null;
  date: string;
  isDemo: boolean;
}

export async function loadApplications(
  userId: string,
  period: PeriodKey,
  kind: KindFilter,
): Promise<DashboardApplication[]> {
  const rows = await db
    .select({
      id: applications.id,
      kind: applications.kind,
      status: applications.status,
      title: applications.title,
      appliedAt: applications.appliedAt,
      createdAt: applications.createdAt,
      isDemo: applications.isDemo,
      company: companies.name,
    })
    .from(applications)
    .leftJoin(companies, eq(companies.id, applications.companyId))
    .where(
      and(eq(applications.userId, userId), kind === "all" ? undefined : eq(applications.kind, kind)),
    );

  const days = PERIODS.find((p) => p.key === period)?.days ?? null;
  const since = days ? Date.now() - days * 86_400_000 : null;
  const inPeriod = rows.filter((r) => !since || (r.appliedAt ?? r.createdAt).getTime() >= since);
  if (inPeriod.length === 0) return [];

  const events = await db
    .select({ applicationId: applicationEvents.applicationId, toStatus: applicationEvents.toStatus })
    .from(applicationEvents)
    .where(
      inArray(
        applicationEvents.applicationId,
        inPeriod.map((r) => r.id),
      ),
    );
  const reached = new Map<string, Status[]>();
  for (const e of events) {
    const list = reached.get(e.applicationId) ?? [];
    list.push(e.toStatus);
    reached.set(e.applicationId, list);
  }

  return inPeriod
    .map((r) => ({
      id: r.id,
      kind: r.kind,
      status: r.status,
      reached: [...new Set([...(reached.get(r.id) ?? []), r.status])],
      title: r.title,
      company: r.company,
      date: (r.appliedAt ?? r.createdAt).toISOString(),
      isDemo: r.isDemo,
    }))
    .sort((a, b) => b.date.localeCompare(a.date));
}
