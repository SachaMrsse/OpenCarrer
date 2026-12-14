import "server-only";
import { eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";

export const WIDGETS = [
  { id: "stats", label: "Statistiques principales" },
  { id: "flow", label: "Flux des candidatures (Sankey)" },
  { id: "todo", label: "Candidatures à finaliser" },
  { id: "recent", label: "Activité récente" },
] as const;

export type WidgetId = (typeof WIDGETS)[number]["id"];

export async function getHiddenWidgets(userId: string): Promise<string[]> {
  const rows = await db
    .select({ hidden: schema.userSettings.hiddenWidgets })
    .from(schema.userSettings)
    .where(eq(schema.userSettings.userId, userId))
    .limit(1);
  return rows[0]?.hidden ?? [];
}

export async function setHiddenWidgets(userId: string, hidden: string[]) {
  await db
    .insert(schema.userSettings)
    .values({ userId, hiddenWidgets: hidden })
    .onConflictDoUpdate({ target: schema.userSettings.userId, set: { hiddenWidgets: hidden } });
}
