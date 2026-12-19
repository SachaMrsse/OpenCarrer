import "server-only";
import { and, eq, sql } from "drizzle-orm";
import { getCompany } from "@/lib/data/companies";
import { db, schema } from "@/lib/db";
import { requireCredential } from "@/lib/integrations/credentials";
import { exaProvider } from "@/lib/search/providers/exa";
import { cleanAiText } from "@/lib/text/clean";

const SUMMARY_QUERY =
  "Réponds en français, sans markdown, sans tirets longs, en 4 lignes courtes (une phrase chacune), chacune commençant exactement par ces libellés : « Ce qu'ils font : », « Taille : », « Actualité : », « Où tu peux aider : » (en quoi un profil junior en business, go-to-market, data ou venture leur serait utile maintenant).";

/** Reads the company's own site through Exa and stores a short brief. */
export async function analyzeCompany(userId: string, companyId: string) {
  const company = await getCompany(userId, companyId);
  if (!company) throw new Error("Entreprise introuvable.");
  if (!company.website) throw new Error("Ajoute d'abord le site web de l'entreprise.");
  const { secret } = await requireCredential(userId, "exa");
  const [page] = await exaProvider.contents!(secret!, [company.website], {
    textChars: 1500,
    summaryQuery: SUMMARY_QUERY,
  });
  const intel = page?.summary
    ? page.summary
        .split(/\n+/)
        .map((l) => cleanAiText(l))
        .filter(Boolean)
        .join("\n")
    : (page?.text ?? "").trim();
  if (!intel) throw new Error("Exa n'a rien pu lire sur ce site.");
  await db
    .update(schema.companies)
    .set({
      intel: intel.slice(0, 4000),
      intelUpdatedAt: sql`now()`,
      description: company.description ?? page?.text?.slice(0, 400) ?? null,
    })
    .where(and(eq(schema.companies.userId, userId), eq(schema.companies.id, companyId)));
  return intel;
}
