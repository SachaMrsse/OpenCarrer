export interface SearchQuery {
  query: string;
  numResults?: number;
  category?: "company" | "people" | "news" | "research paper";
  includeDomains?: string[];
}

export interface SearchResult {
  title: string;
  url: string;
  publishedDate?: string;
  text?: string;
}

export interface SearchProvider {
  id: string;
  name: string;
  search(apiKey: string, q: SearchQuery): Promise<SearchResult[]>;
}
