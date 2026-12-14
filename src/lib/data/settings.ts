import "server-only";
import { eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { DEFAULT_SETTINGS, type OutreachSettings } from "@/lib/outreach/template";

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

const AI_CHOICES = ["auto", "claude-cli", "anthropic", "openai", "gemini"] as const;
export type AIPreference = (typeof AI_CHOICES)[number];

export async function getAIPreference(userId: string): Promise<AIPreference> {
  const rows = await db
    .select({ prefs: schema.userSettings.preferences })
    .from(schema.userSettings)
    .where(eq(schema.userSettings.userId, userId))
    .limit(1);
  const value = (rows[0]?.prefs as { aiProvider?: string } | undefined)?.aiProvider;
  return AI_CHOICES.includes(value as AIPreference) ? (value as AIPreference) : "auto";
}

export async function setAIPreference(userId: string, value: string) {
  if (!AI_CHOICES.includes(value as AIPreference)) throw new Error("Invalid AI provider");
  const current = await db
    .select({ prefs: schema.userSettings.preferences })
    .from(schema.userSettings)
    .where(eq(schema.userSettings.userId, userId))
    .limit(1);
  const preferences = { ...((current[0]?.prefs as object) ?? {}), aiProvider: value };
  await db
    .insert(schema.userSettings)
    .values({ userId, preferences })
    .onConflictDoUpdate({ target: schema.userSettings.userId, set: { preferences } });
}

async function readPreferences(userId: string): Promise<Record<string, unknown>> {
  const rows = await db
    .select({ prefs: schema.userSettings.preferences })
    .from(schema.userSettings)
    .where(eq(schema.userSettings.userId, userId))
    .limit(1);
  return (rows[0]?.prefs as Record<string, unknown>) ?? {};
}

/** The outreach email template (message, signature, hidden copy), with defaults for what is not set. */
export async function getOutreachSettings(userId: string): Promise<OutreachSettings> {
  const saved = ((await readPreferences(userId)).outreach ?? {}) as Partial<OutreachSettings>;
  return {
    fr: { ...DEFAULT_SETTINGS.fr, ...saved.fr },
    en: { ...DEFAULT_SETTINGS.en, ...saved.en },
    bcc: saved.bcc ?? DEFAULT_SETTINGS.bcc,
  };
}

export async function setOutreachSettings(userId: string, outreach: OutreachSettings) {
  const preferences = { ...(await readPreferences(userId)), outreach };
  await db
    .insert(schema.userSettings)
    .values({ userId, preferences })
    .onConflictDoUpdate({ target: schema.userSettings.userId, set: { preferences } });
}
