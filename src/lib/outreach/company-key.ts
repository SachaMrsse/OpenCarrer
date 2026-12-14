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
  // A name made only of noise words ("France", "SA") keeps its plain form.
  return key || name.toLowerCase().replace(/[^a-z0-9]+/g, "");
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
  const seen = new Map<string, string>();
  for (const r of rows) {
    for (const k of [`n:${companyKey(r.name)}`, r.domain ? `d:${r.domain}` : null]) {
      if (!k) continue;
      const other = seen.get(k);
      if (other) union(other, r.id);
      else seen.set(k, r.id);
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
