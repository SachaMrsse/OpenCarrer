import type { SearchProvider } from "./interfaces/search-provider";
import { exaProvider } from "./providers/exa";

export const searchProviders: Record<string, SearchProvider> = {
  [exaProvider.id]: exaProvider,
};
