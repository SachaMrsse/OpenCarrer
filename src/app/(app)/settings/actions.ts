"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { setHiddenWidgets, WIDGETS } from "@/lib/data/settings";
import { deleteCredential, saveCredential, verifyIntegration } from "@/lib/integrations/credentials";
import { getIntegration } from "@/lib/integrations/registry";

export interface ActionResult {
  ok: boolean;
  message: string;
}

const secretSchema = z.string().trim().max(1000);
const urlSchema = z.url({ protocol: /^https?$/ });

export async function saveIntegrationAction(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  const user = await requireUser();
  const def = getIntegration(String(form.get("provider")));
  if (!def?.available) return { ok: false, message: "Intégration inconnue ou indisponible." };

  const secret = secretSchema.safeParse(form.get("secret") ?? "");
  if (!secret.success) return { ok: false, message: "Clé invalide." };

  const config: Record<string, string> = {};
  for (const f of def.fields) {
    const raw = String(form.get(f.key) ?? "").trim();
    if (raw && f.key.toLowerCase().endsWith("url") && !urlSchema.safeParse(raw).success) {
      return { ok: false, message: `${f.label} : URL invalide (http:// ou https://).` };
    }
    config[f.key] = raw;
  }

  // Empty secret field = keep the key already saved.
  await saveCredential(user.id, def.id, secret.data || null, config);
  const result = await verifyIntegration(user.id, def.id);
  revalidatePath("/settings");
  return { ok: result.status === "connected", message: result.message };
}

export async function testIntegrationAction(provider: string): Promise<ActionResult> {
  const user = await requireUser();
  const result = await verifyIntegration(user.id, provider);
  revalidatePath("/settings");
  return { ok: result.status === "connected", message: result.message };
}

export async function removeIntegrationAction(provider: string): Promise<ActionResult> {
  const user = await requireUser();
  if (!getIntegration(provider)) return { ok: false, message: "Intégration inconnue." };
  await deleteCredential(user.id, provider);
  revalidatePath("/settings");
  return { ok: true, message: "Clé supprimée." };
}

export async function saveWidgetsAction(form: FormData) {
  const user = await requireUser();
  const visible = new Set(form.getAll("visible").map(String));
  await setHiddenWidgets(
    user.id,
    WIDGETS.map((w) => w.id).filter((id) => !visible.has(id)),
  );
  revalidatePath("/");
  revalidatePath("/settings/appearance");
}
