import "server-only";
import { and, desc, eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { coverText, matchesTrack, slugify } from "@/lib/explore/tracks";
import type { Status } from "@/lib/stats/funnel";

const { applications, companies, profiles } = schema;
const FRESH: Status[] = ["discovered", "saved", "to_apply"];
const SENT: Status[] = ["discovered", "saved", "to_apply", "preparing"];

/** Everything the Explorer shows, from the user's own data only. */
export async function exploreData(userId: string) {
  const weekAgo = new Date(Date.now() - 7 * 864e5);
  const [[profile], jobs, followed] = await Promise.all([
    db
      .select({ roles: profiles.targetRoles, places: profiles.targetLocations })
      .from(profiles)
      .where(eq(profiles.userId, userId)),
    db
      .select({
        id: applications.id,
        title: applications.title,
        status: applications.status,
        source: applications.source,
        sourceUrl: applications.sourceUrl,
        createdAt: applications.createdAt,
        company: companies.name,
      })
      .from(applications)
      .leftJoin(companies, eq(companies.id, applications.companyId))
      .where(and(eq(applications.userId, userId), eq(applications.kind, "job"), eq(applications.isDemo, false)))
      .orderBy(desc(applications.createdAt))
      .limit(2000),
    db
      .select({ id: companies.id, name: companies.name })
      .from(companies)
      .where(and(eq(companies.userId, userId), eq(companies.isFavorite, true), eq(companies.isDemo, false)))
      .orderBy(desc(companies.updatedAt))
      .limit(40),
  ]);

  const roles = profile?.roles ?? [];
  const places = profile?.places ?? [];
  const tracks = roles.map((role, i) => {
    const mine = jobs.filter((j) => matchesTrack(j.title, role));
    return {
      slug: slugify(role),
      role,
      cover: coverText(role),
      tone: i,
      offers: mine.length,
      sent: mine.filter((j) => !SENT.includes(j.status)).length,
      fresh: mine.filter((j) => j.createdAt >= weekAgo).length,
    };
  });

  return {
    roles,
    places,
    tracks,
    followed,
    newThisWeek: jobs.filter((j) => j.createdAt >= weekAgo).length,
    brief: jobs.filter((j) => FRESH.includes(j.status)).slice(0, 6),
  };
}

/** Offers saved for one track, newest first. */
export async function trackOffers(userId: string, role: string) {
  const rows = await db
    .select({ id: applications.id, title: applications.title })
    .from(applications)
    .where(and(eq(applications.userId, userId), eq(applications.kind, "job")))
    .limit(2000);
  return rows.filter((r) => matchesTrack(r.title, role)).map((r) => r.id);
}
