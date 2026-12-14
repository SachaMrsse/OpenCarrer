import "server-only";
import { and, eq, isNotNull } from "drizzle-orm";
import { knownCompanyDomains } from "@/lib/data/crm";
import { db, schema } from "@/lib/db";
import { normalizeDomain } from "@/lib/import/mapping";
import { requireCredential } from "@/lib/integrations/credentials";
import { exaProvider } from "@/lib/search/providers/exa";

export interface CompanyHit {
  name: string;
  domain: string;
  url: string;
  snippet: string;
}

/** "Mistral AI | Frontier AI in your hands" -> "Mistral AI" */
export function cleanCompanyName(title: string, domain: string) {
  const first = title.split(/\s+[|·–—-]\s+|:\s/)[0].trim();
  return first && first.length <= 60 ? first : domain;
}

/** Company discovery with Exa. Companies already in the CRM are excluded upstream. */
export async function discoverCompanies(userId: string, query: string, numResults = 10): Promise<CompanyHit[]> {
  const { secret } = await requireCredential(userId, "exa");
  const known = await knownCompanyDomains(userId);
  const results = await exaProvider.search(secret!, {
    query,
    category: "company",
    numResults,
    excludeDomains: known.slice(0, 1000),
    textChars: 300,
  });
  const seen = new Set(known);
  const hits: CompanyHit[] = [];
  for (const r of results) {
    const domain = normalizeDomain(r.url);
    if (!domain || seen.has(domain)) continue;
    seen.add(domain);
    hits.push({
      name: cleanCompanyName(r.title, domain),
      domain,
      url: r.url,
      snippet: (r.text ?? "").replace(/\s+/g, " ").slice(0, 280),
    });
  }
  return hits;
}

export interface JobHit {
  title: string;
  url: string;
  source: string;
  snippet: string;
  publishedDate?: string;
  alreadySaved: boolean;
}

/** Job offer search with Exa. You review and add the ones you want. */
export async function searchJobs(userId: string, query: string, numResults = 10): Promise<JobHit[]> {
  const { secret } = await requireCredential(userId, "exa");
  const results = await exaProvider.search(secret!, { query, numResults, textChars: 300 });
  const saved = await db
    .select({ url: schema.applications.sourceUrl })
    .from(schema.applications)
    .where(and(eq(schema.applications.userId, userId), isNotNull(schema.applications.sourceUrl)));
  const savedUrls = new Set(saved.map((s) => s.url));
  return results.map((r) => ({
    title: r.title,
    url: r.url,
    source: normalizeDomain(r.url) ?? "",
    snippet: (r.text ?? "").replace(/\s+/g, " ").slice(0, 280),
    publishedDate: r.publishedDate,
    alreadySaved: savedUrls.has(r.url),
  }));
}
