// Company email formats: learn "{first}.{last}" from one known address, apply it to colleagues.
// Pure functions, tested.

export type Pattern = string;

const GENERIC =
  /^(contact|hello|bonjour|info|infos|jobs?|careers?|recrutement|rh|hr|talent|team|admin|support|press|presse|stage|stages|candidature|office|mail)$/;

/** contact@, jobs@, hello@…: a shared box, not a person. */
const isGenericLocal = (local: string) => GENERIC.test(local.toLowerCase());

/** "Marie-Claire D'Arc" -> ["marie-claire", "darc"]. Accents and apostrophes removed, lower case. */
export function nameParts(fullName: string): { first: string; last: string } | null {
  const clean = (s: string) =>
    s
      .normalize("NFD")
      .replace(/\p{M}/gu, "")
      .toLowerCase()
      .replace(/['’.]/g, "")
      .replace(/[^a-z-]/g, "");
  const words = fullName.trim().split(/\s+/).map(clean).filter(Boolean);
  if (words.length < 2) return null;
  return { first: words[0], last: words.slice(1).join("") };
}

function candidates(first: string, last: string): [Pattern, string][] {
  const f = first[0];
  const l = last[0];
  return [
    ["{first}.{last}", `${first}.${last}`],
    ["{first}{last}", `${first}${last}`],
    ["{first}_{last}", `${first}_${last}`],
    ["{first}-{last}", `${first}-${last}`],
    ["{f}.{last}", `${f}.${last}`],
    ["{f}{last}", `${f}${last}`],
    ["{first}.{l}", `${first}.${l}`],
    ["{first}{l}", `${first}${l}`],
    ["{last}.{first}", `${last}.${first}`],
    ["{last}{first}", `${last}${first}`],
    ["{last}{f}", `${last}${f}`],
    ["{last}", last],
    ["{first}", first],
  ];
}

/** The format an address follows for this person, or null (generic box, or unrelated). */
export function detectPattern(email: string, fullName: string): Pattern | null {
  const [local] = email.toLowerCase().split("@");
  const parts = nameParts(fullName);
  if (!local || !parts || GENERIC.test(local)) return null;
  // Compound first names are written both ways: "jean-marc" and "jeanmarc".
  for (const first of new Set([parts.first, parts.first.replace(/-/g, "")])) {
    const hit = candidates(first, parts.last.replace(/-/g, "")).find(([, v]) => v === local);
    if (hit) return hit[0];
  }
  return null;
}

export function applyPattern(pattern: Pattern, fullName: string, domain: string): string | null {
  const parts = nameParts(fullName);
  if (!parts) return null;
  const first = parts.first.replace(/-/g, "");
  const last = parts.last.replace(/-/g, "");
  const local = pattern
    .replace("{first}", first)
    .replace("{last}", last)
    .replace("{f}", first[0])
    .replace("{l}", last[0]);
  return `${local}@${domain.toLowerCase()}`;
}

/** The most common format among known addresses of one domain (needs at least one real person). */
export function companyPattern(known: { email: string; fullName: string }[], domain: string) {
  const counts = new Map<Pattern, number>();
  for (const k of known) {
    if (!k.email.toLowerCase().endsWith(`@${domain.toLowerCase()}`)) continue;
    const p = detectPattern(k.email, k.fullName);
    if (p) counts.set(p, (counts.get(p) ?? 0) + 1);
  }
  const best = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
  return best ? { pattern: best[0], seen: best[1] } : null;
}

/** "{first}.{last}" -> "prenom.nom", for display. */
export function readablePattern(pattern: string): string {
  return pattern.replace("{first}", "prenom").replace("{last}", "nom").replace("{f}", "p").replace("{l}", "n");
}

/**
 * The address format a company uses, read from public pages that show real addresses
 * ("Jane Doe, jane.doe@acme.com"). A name next to the address decides; otherwise only an
 * unambiguous shape counts ("jane.doe" -> prenom.nom). Returns the most frequent one.
 */
export function patternFromText(text: string, domain: string): { pattern: Pattern; seen: number } | null {
  const d = domain.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const counts = new Map<Pattern, number>();
  for (const m of text.matchAll(new RegExp(`([a-z0-9._%+-]+)@${d}\\b`, "gi"))) {
    const local = m[1].toLowerCase();
    if (isGenericLocal(local) || /\d/.test(local)) continue;
    const near = text.slice(Math.max(0, m.index - 140), m.index + m[0].length + 60);
    // Overlapping pairs: "Contact Jane Doe" gives "Contact Jane" and "Jane Doe".
    const names = [...near.matchAll(/(?=(\p{Lu}[\p{Ll}'’-]+\s+\p{Lu}[\p{Ll}'’-]+))/gu)].map((x) => x[1]);
    let p = names.map((n) => detectPattern(`${local}@x`, n)).find(Boolean) ?? null;
    if (!p) {
      const [a, b, extra] = local.split(".");
      if (!extra && b && b.length >= 2) p = a.length === 1 ? "{f}.{last}" : a.length >= 2 ? "{first}.{last}" : null;
    }
    if (p) counts.set(p, (counts.get(p) ?? 0) + 1);
  }
  const best = [...counts.entries()].sort((x, y) => y[1] - x[1])[0];
  return best ? { pattern: best[0], seen: best[1] } : null;
}
