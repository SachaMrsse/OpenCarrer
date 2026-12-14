import "server-only";
import { and, eq, sql } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import type { Status } from "@/lib/stats/funnel";

// Demo data is flagged with is_demo = true everywhere, shown with a banner in
// the UI, and removable in one click. Company names are fictional.

const COMPANIES = [
  ["Nordlys AI", "nordlys-ai.example", "IA", "11-50", "Paris"],
  ["Datavera", "datavera.example", "Data", "51-200", "Lyon"],
  ["Kestrel Robotics", "kestrel.example", "Robotique", "11-50", "Berlin"],
  ["Lumen Health", "lumen-health.example", "Santé", "201-500", "Paris"],
  ["Orbitale", "orbitale.example", "Spatial", "51-200", "Toulouse"],
  ["Cobalt Finance", "cobalt.example", "Fintech", "501-1000", "Londres"],
  ["Sylva Climate", "sylva.example", "Climat", "11-50", "Amsterdam"],
  ["Mosaic Labs", "mosaic.example", "IA", "1-10", "Paris"],
] as const;

const TITLES = [
  "Stage Data Scientist",
  "Stage Data Analyst",
  "Stage ML Engineer",
  "Stage AI Engineer",
  "Alternance Data",
];

// Small deterministic PRNG so the demo looks the same on every machine.
function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

function demoPath(r: () => number): Status[] {
  const x = r();
  if (x < 0.06) return ["saved"];
  if (x < 0.12) return ["applied"];
  if (x < 0.55) return ["applied", "no_response"];
  if (x < 0.75) return ["applied", "rejected"];
  if (x < 0.78) return ["applied", "withdrawn"];
  const y = r();
  if (y < 0.3) return ["applied", "interview", "rejected"];
  if (y < 0.4) return ["applied", "interview"];
  if (y < 0.55) return ["applied", "interview", "technical_interview", "rejected"];
  if (y < 0.65) return ["applied", "interview", "technical_interview", "final_interview", "rejected"];
  if (y < 0.85) return ["applied", "interview", "technical_interview", "final_interview", "offer", "accepted"];
  return ["applied", "interview", "final_interview", "offer", "declined"];
}

export async function seedDemoData(userId: string) {
  // One transaction: a failure leaves nothing behind, and a lock per user
  // serializes concurrent clicks instead of creating duplicates.
  await db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${"demo:" + userId}))`);
    await clearDemoData(userId, tx);
    await insertDemo(userId, tx);
  });
}

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

async function insertDemo(userId: string, db: Tx) {
  const r = rng(42);
  const companyRows = await db
    .insert(schema.companies)
    .values(
      COMPANIES.map(([name, domain, sector, sizeRange, location]) => ({
        userId,
        name,
        domain,
        website: `https://${domain}`,
        sector,
        sizeRange,
        location,
        isDemo: true,
      })),
    )
    .returning({ id: schema.companies.id });

  for (let i = 0; i < 64; i++) {
    const path = demoPath(r);
    const daysAgo = Math.floor(r() * 150);
    const start = new Date(Date.now() - daysAgo * 86_400_000);
    const sent = path[0] === "applied";
    const [created] = await db
      .insert(schema.applications)
      .values({
        userId,
        companyId: companyRows[Math.floor(r() * companyRows.length)].id,
        kind: r() < 0.35 ? "spontaneous" : "job",
        title: TITLES[Math.floor(r() * TITLES.length)],
        status: path[path.length - 1],
        source: "Démo",
        appliedAt: sent ? start : null,
        isDemo: true,
        createdAt: start,
      })
      .returning({ id: schema.applications.id });

    await db.insert(schema.applicationEvents).values(
      path.map((status, step) => ({
        userId,
        applicationId: created.id,
        fromStatus: step === 0 ? null : path[step - 1],
        toStatus: status,
        occurredAt: new Date(start.getTime() + step * 6 * 86_400_000),
      })),
    );
  }
}

export async function clearDemoData(userId: string, tx: Tx | typeof db = db) {
  // Events cascade from applications.
  await tx
    .delete(schema.applications)
    .where(and(eq(schema.applications.userId, userId), eq(schema.applications.isDemo, true)));
  await tx.delete(schema.contacts).where(and(eq(schema.contacts.userId, userId), eq(schema.contacts.isDemo, true)));
  await tx.delete(schema.companies).where(and(eq(schema.companies.userId, userId), eq(schema.companies.isDemo, true)));
}

export async function hasDemoData(userId: string) {
  const rows = await db
    .select({ id: schema.applications.id })
    .from(schema.applications)
    .where(and(eq(schema.applications.userId, userId), eq(schema.applications.isDemo, true)))
    .limit(1);
  return rows.length > 0;
}
