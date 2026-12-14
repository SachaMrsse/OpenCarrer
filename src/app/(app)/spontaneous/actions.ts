"use server";

import { requireUser } from "@/lib/auth/session";
import { discoverCompanies, type CompanyHit } from "@/lib/outreach/discover";

export type DiscoverState = { ok: boolean; message: string; hits: CompanyHit[] } | null;

export async function discoverAction(_prev: DiscoverState, form: FormData): Promise<DiscoverState> {
  const user = await requireUser();
  const query = String(form.get("query") ?? "")
    .trim()
    .slice(0, 300);
  const n = Math.min(25, Math.max(5, Number(form.get("n")) || 10));
  if (!query) return { ok: false, message: "Décris les entreprises que tu cherches.", hits: [] };
  try {
    const hits = await discoverCompanies(user.id, query, n);
    return {
      ok: true,
      message: hits.length
        ? `${hits.length} entreprises que tu ne connais pas encore.`
        : "Rien de nouveau : essaie une autre formulation.",
      hits,
    };
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : "Erreur.", hits: [] };
  }
}
