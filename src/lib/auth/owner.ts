import "server-only";
import { asc, count } from "drizzle-orm";
import { cache } from "react";
import { db, schema } from "@/lib/db";

/**
 * The instance owner is the first account created. Only the owner may use the
 * server-level credentials from .env (API keys, mailbox, local Claude CLI).
 */
export const getOwnerId = cache(async (): Promise<string | null> => {
  const [first] = await db
    .select({ id: schema.user.id })
    .from(schema.user)
    .orderBy(asc(schema.user.createdAt))
    .limit(1);
  return first?.id ?? null;
});

export async function hasAnyUser(): Promise<boolean> {
  const [{ n }] = await db.select({ n: count() }).from(schema.user);
  return n > 0;
}

/** Sign-up is open for the first account only, unless ALLOW_SIGNUP=true (multi-user instances). */
export async function signupOpen(): Promise<boolean> {
  return process.env.ALLOW_SIGNUP === "true" || !(await hasAnyUser());
}
