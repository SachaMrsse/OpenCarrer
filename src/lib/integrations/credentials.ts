import "server-only";
import { and, eq } from "drizzle-orm";
import { decryptSecret, encryptSecret, secretHint } from "@/lib/crypto";
import { db, schema } from "@/lib/db";
import { getIntegration, hasCredentials, type IntegrationDefinition } from "./registry";
import type { IntegrationStatus, ResolvedCredential, VerifyResult } from "./types";

const { integrationCredentials: ic } = schema;

async function findRow(userId: string, provider: string) {
  const rows = await db
    .select()
    .from(ic)
    .where(and(eq(ic.userId, userId), eq(ic.provider, provider)))
    .limit(1);
  return rows[0];
}

/**
 * Resolution order: key saved by this user in Settings, then the server env var
 * (self-hosted mode). A user's key is never used for another user.
 */
export async function resolveCredential(
  userId: string,
  def: IntegrationDefinition,
): Promise<ResolvedCredential> {
  const row = await findRow(userId, def.id);
  const savedConfig = (row?.config ?? {}) as Record<string, string>;
  const config: Record<string, string> = {};
  for (const f of def.fields) {
    config[f.key] = savedConfig[f.key] || process.env[f.envVar] || f.defaultValue || "";
  }
  if (row?.encryptedSecret) {
    return { secret: decryptSecret(row.encryptedSecret), config, source: "user" };
  }
  const env = process.env[def.envSecret];
  if (env) return { secret: env, config, source: "env" };
  return { secret: null, config, source: null };
}

export interface IntegrationView {
  id: string;
  status: IntegrationStatus;
  source: "user" | "env" | null;
  secretHint: string | null;
  config: Record<string, string>;
  lastCheckedAt: string | null;
  lastMessage: string | null;
}

export async function getIntegrationView(userId: string, def: IntegrationDefinition): Promise<IntegrationView> {
  const row = await findRow(userId, def.id);
  const resolved = def.available ? await resolveCredential(userId, def) : null;
  const ready = resolved ? hasCredentials(def, resolved) : false;
  return {
    id: def.id,
    status: ready ? (row?.status ?? "not_configured") : "not_configured",
    source: ready ? (resolved?.source ?? "env") : null,
    secretHint: row?.secretHint ?? (resolved?.source === "env" ? "variable d'environnement" : null),
    config: resolved?.config ?? {},
    lastCheckedAt: row?.lastCheckedAt?.toISOString() ?? null,
    lastMessage: row?.lastError ?? null,
  };
}

export async function saveCredential(
  userId: string,
  provider: string,
  secret: string | null,
  config: Record<string, string>,
) {
  const values = {
    userId,
    provider,
    config,
    ...(secret ? { encryptedSecret: encryptSecret(secret), secretHint: secretHint(secret) } : {}),
    status: "not_configured" as const,
    lastError: null,
  };
  await db
    .insert(ic)
    .values(values)
    .onConflictDoUpdate({ target: [ic.userId, ic.provider], set: { ...values, updatedAt: new Date() } });
}

export async function deleteCredential(userId: string, provider: string) {
  await db.delete(ic).where(and(eq(ic.userId, userId), eq(ic.provider, provider)));
}

export async function recordVerification(userId: string, provider: string, result: VerifyResult) {
  await db
    .insert(ic)
    .values({
      userId,
      provider,
      status: result.status,
      lastError: result.message,
      lastCheckedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: [ic.userId, ic.provider],
      set: { status: result.status, lastError: result.message, lastCheckedAt: new Date() },
    });
}

export async function verifyIntegration(userId: string, provider: string): Promise<VerifyResult> {
  const def = getIntegration(provider);
  if (!def?.available || !def.verify) {
    return { status: "connection_error", message: "Intégration pas encore disponible." };
  }
  const cred = await resolveCredential(userId, def);
  if (!hasCredentials(def, cred)) {
    const result: VerifyResult = def.requiresSecret
      ? { status: "connection_error", message: "Aucune clé configurée." }
      : await def.verify(cred);
    await recordVerification(userId, provider, result);
    return result;
  }
  const result = await def.verify(cred);
  await recordVerification(userId, provider, result);
  return result;
}
