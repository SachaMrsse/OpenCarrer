interface SearchQuery {
  query: string;
  numResults?: number;
  category?: "company" | "people" | "news";
  includeDomains?: string[];
  /** Domains already in the CRM, so discovery does not return what you already know. */
  excludeDomains?: string[];
  /** Characters of page text to return with each result (0 = none). */
  textChars?: number;
  /** Only pages published after this date (ISO), for fresh job posts. */
  startPublishedDate?: string;
}

export interface SearchResult {
  title: string;
  url: string;
  publishedDate?: string;
  text?: string;
  favicon?: string;
}

interface ContentsResult {
  url: string;
  title?: string;
  text?: string;
  summary?: string;
}

export interface SearchProvider {
  id: string;
  name: string;
  search(apiKey: string, q: SearchQuery): Promise<SearchResult[]>;
  /** Reads pages (e.g. a company site). Optional: not every provider can. */
  contents?(
    apiKey: string,
    urls: string[],
    opts: { textChars?: number; summaryQuery?: string },
  ): Promise<ContentsResult[]>;
}
