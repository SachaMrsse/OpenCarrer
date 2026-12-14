import "server-only";
import { and, count, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/lib/db";

export interface OnboardingStep {
  id: string;
  label: string;
  hint: string;
  href: string;
  done: boolean;
  optional?: boolean;
}

export async function getOnboarding(userId: string): Promise<OnboardingStep[]> {
  const [profile] = await db
    .select({ headline: schema.profiles.headline, roles: schema.profiles.targetRoles })
    .from(schema.profiles)
    .where(eq(schema.profiles.userId, userId));
  const connected = await db
    .select({ provider: schema.integrationCredentials.provider })
    .from(schema.integrationCredentials)
    .where(
      and(
        eq(schema.integrationCredentials.userId, userId),
        eq(schema.integrationCredentials.status, "connected"),
        inArray(schema.integrationCredentials.provider, [
          "claude-cli",
          "anthropic",
          "openai",
          "email",
          "exa",
          "openclaw",
        ]),
      ),
    );
  const [{ n: contacts }] = await db
    .select({ n: count() })
    .from(schema.contacts)
    .where(and(eq(schema.contacts.userId, userId), eq(schema.contacts.isDemo, false)));
  const has = (p: string) => connected.some((c) => c.provider === p);

  return [
    {
      id: "profile",
      label: "Décris ce que tu cherches",
      hint: "Titre et postes visés : la base de toutes les recherches.",
      href: "/profile",
      done: Boolean(profile?.headline && profile.roles.length),
    },
    {
      id: "ai",
      label: "Connecte une IA",
      hint: "Ton abonnement Claude (gratuit en plus) ou une clé API.",
      href: "/settings",
      done: has("claude-cli") || has("anthropic") || has("openai"),
    },
    {
      id: "contacts",
      label: "Importe tes contacts",
      hint: "Ton Excel existant, pour ne jamais rechercher deux fois.",
      href: "/contacts?import=1",
      done: contacts > 0,
    },
    {
      id: "email",
      label: "Connecte ta boîte mail",
      hint: "Pour préparer les brouillons de candidature.",
      href: "/settings",
      done: has("email"),
    },
    {
      id: "exa",
      label: "Connecte Exa",
      hint: "Pour découvrir des entreprises.",
      href: "/settings",
      done: has("exa"),
      optional: true,
    },
    {
      id: "openclaw",
      label: "Connecte OpenClaw",
      hint: "Pour déléguer les actions à tes agents.",
      href: "/settings/agents",
      done: has("openclaw"),
      optional: true,
    },
  ];
}
