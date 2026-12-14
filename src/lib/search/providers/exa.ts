import type { SearchProvider } from "../interfaces/search-provider";

const EXA_URL = "https://api.exa.ai";

export const exaProvider: SearchProvider = {
  id: "exa",
  name: "Exa",
  async search(apiKey, q) {
    const res = await fetch(`${EXA_URL}/search`, {
      method: "POST",
      headers: { "x-api-key": apiKey, "Content-Type": "application/json" },
      body: JSON.stringify({
        query: q.query,
        numResults: q.numResults ?? 10,
        category: q.category,
        includeDomains: q.includeDomains,
        excludeDomains: q.excludeDomains?.length ? q.excludeDomains : undefined,
      }),
      signal: AbortSignal.timeout(30_000),
    });
    if (!res.ok) throw Object.assign(new Error(`Exa: HTTP ${res.status}`), { status: res.status });
    const json = (await res.json()) as { results: SearchResultRaw[] };
    return json.results.map((r) => ({
      title: r.title ?? r.url,
      url: r.url,
      publishedDate: r.publishedDate ?? undefined,
      text: r.text ?? undefined,
    }));
  },
};

interface SearchResultRaw {
  title?: string | null;
  url: string;
  publishedDate?: string | null;
  text?: string | null;
}
