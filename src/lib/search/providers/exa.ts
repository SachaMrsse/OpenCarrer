import type { SearchProvider } from "../interfaces/search-provider";

// Exa API (https://docs.exa.ai/reference/search). Note: the "company" and
// "people" categories reject date filters, and "people" rejects excludeDomains.
const EXA_URL = "https://api.exa.ai";

async function post<T>(apiKey: string, path: string, body: unknown): Promise<T> {
  const res = await fetch(`${EXA_URL}${path}`, {
    method: "POST",
    headers: { "x-api-key": apiKey, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(45_000),
  });
  if (!res.ok) throw Object.assign(new Error(`Exa: HTTP ${res.status}`), { status: res.status });
  return (await res.json()) as T;
}

interface Raw {
  title?: string | null;
  url: string;
  publishedDate?: string | null;
  text?: string | null;
  summary?: string | null;
  favicon?: string | null;
}

export const exaProvider: SearchProvider = {
  id: "exa",
  name: "Exa",
  async search(apiKey, q) {
    const json = await post<{ results: Raw[] }>(apiKey, "/search", {
      query: q.query,
      numResults: q.numResults ?? 10,
      category: q.category,
      includeDomains: q.includeDomains?.length ? q.includeDomains : undefined,
      excludeDomains: q.excludeDomains?.length && q.category !== "people" ? q.excludeDomains : undefined,
      contents: q.textChars ? { text: { maxCharacters: q.textChars } } : undefined,
      startPublishedDate: q.startPublishedDate,
    });
    return json.results.map((r) => ({
      title: r.title ?? r.url,
      url: r.url,
      publishedDate: r.publishedDate ?? undefined,
      text: r.text ?? undefined,
      favicon: r.favicon ?? undefined,
    }));
  },
  async contents(apiKey, urls, opts) {
    const json = await post<{ results: Raw[] }>(apiKey, "/contents", {
      urls,
      text: opts.textChars ? { maxCharacters: opts.textChars } : undefined,
      summary: opts.summaryQuery ? { query: opts.summaryQuery } : undefined,
    });
    return json.results.map((r) => ({
      url: r.url,
      title: r.title ?? undefined,
      text: r.text ?? undefined,
      summary: r.summary ?? undefined,
    }));
  },
};
