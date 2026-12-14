// Pure helpers to recognize the same company written two ways (tested).

// Legal forms and a trailing country or city: "Qonto France", "Alan SAS". Not "Paris Habitat".
const NOISE = /(\s+(sas|sasu|sa|inc|ltd|llc|gmbh|plc|france|paris))+\s*$/;

/** "Speedinvest (Paris)", "Speedinvest" and "SPEEDINVEST SAS" give the same key. */
export function companyKey(name: string): string {
  const key = name
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/\([^)]*\)/g, " ")
    .replace(/[.,]/g, " ")
    .trim()
    .replace(NOISE, "")
    .replace(/[^a-z0-9]+/g, "");
  // A name made only of noise words ("France", "SA") keeps its plain form; a name with no
  // Latin letters ("腾讯") keeps itself, so two such names never share an empty key.
  return key || name.toLowerCase().replace(/[^a-z0-9]+/g, "") || name.trim().toLowerCase();
}

export interface DedupeCandidate {
  id: string;
  name: string;
  domain: string | null;
  tier: string | null;
  isFavorite: boolean;
  filled: number;
  createdAt: Date;
}

/** Groups of companies that are the same one; the first of each group is the one to keep. */
export function duplicateGroups<T extends DedupeCandidate>(rows: T[]): T[][] {
  const parent = new Map<string, string>();
  const find = (id: string): string => {
    const p = parent.get(id) ?? id;
    if (p === id) return id;
    const root = find(p);
    parent.set(id, root);
    return root;
  };
  const union = (a: string, b: string) => parent.set(find(b), find(a));
  const seen = new Map<string, T>();
  // Every site already in a group (by root): two sites that differ mean two companies.
  const sites = new Map<string, Set<string>>();
  const sitesOf = (id: string) => sites.get(find(id)) ?? new Set<string>();
  const join = (a: string, b: string) => {
    const merged = new Set([...sitesOf(a), ...sitesOf(b)]);
    union(a, b);
    sites.set(find(a), merged);
  };
  for (const r of rows) {
    if (r.domain) sites.set(r.id, new Set([r.domain]));
    const key = companyKey(r.name);
    for (const k of [key ? `n:${key}` : null, r.domain ? `d:${r.domain}` : null]) {
      if (!k) continue;
      const other = seen.get(k);
      if (!other) {
        seen.set(k, r);
        continue;
      }
      if (find(other.id) === find(r.id)) continue;
      const theirs = sitesOf(other.id);
      const mine = sitesOf(r.id);
      if (k.startsWith("n:") && [...mine].some((d) => theirs.size > 0 && !theirs.has(d))) continue;
      join(other.id, r.id);
    }
  }
  const groups = new Map<string, T[]>();
  for (const r of rows) groups.set(find(r.id), [...(groups.get(find(r.id)) ?? []), r]);
  return [...groups.values()]
    .filter((g) => g.length > 1)
    .map((g) =>
      [...g].sort(
        (a, b) =>
          Number(!a.tier) - Number(!b.tier) ||
          Number(!a.isFavorite) - Number(!b.isFavorite) ||
          b.filled - a.filled ||
          a.createdAt.getTime() - b.createdAt.getTime(),
      ),
    );
}
