"use server";

import { revalidatePath } from "next/cache";
import { TIERS } from "@/lib/outreach/tiers";
import { requireUser } from "@/lib/auth/session";
import { enrichCompanies } from "@/lib/outreach/enrich";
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

export type EnrichState = { ok: boolean; message: string; notes: string[] } | null;

export async function enrichAction(_prev: EnrichState, form: FormData): Promise<EnrichState> {
  const user = await requireUser();
  const n = Math.min(25, Math.max(1, Number(form.get("n")) || 10));
  const tier = TIERS.find((t) => t.id === form.get("tier"))?.id;
  try {
    const r = await enrichCompanies(user.id, n, tier);
    revalidatePath("/spontaneous");
    revalidatePath("/contacts");
    revalidatePath("/companies");
    if (r.processed === 0)
      return {
        ok: true,
        message: "Rien à compléter dans cette sélection : tout est déjà trouvé ou déjà tenté.",
        notes: r.notes,
      };
    const cost = [
      r.hunterCredits > 0 &&
        `${r.hunterCredits} recherche${r.hunterCredits > 1 ? "s" : ""} Hunter facturée${r.hunterCredits > 1 ? "s" : ""}`,
      r.exaSearches > 0 && `${r.exaSearches} recherche${r.exaSearches > 1 ? "s" : ""} Exa`,
    ]
      .filter(Boolean)
      .join(", ");
    return {
      ok: true,
      message: `${r.processed} entreprises traitées : ${r.contacts} personnes ajoutées, ${r.websites} sites trouvés${cost ? ` (${cost})` : " (aucun crédit utilisé)"}. Il en reste ${r.remaining}.`,
      notes: r.notes,
    };
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : "Erreur.", notes: [] };
  }
}
