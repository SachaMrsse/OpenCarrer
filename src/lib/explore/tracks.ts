// Career tracks = the roles from the profile. Pure: unit tested.

export function slugify(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

// Words that, in an offer title, point to the role. Unknown roles match on their own name.
const SYNONYMS: Record<string, string[]> = {
  "go-to-market": [
    "go-to-market",
    "gtm",
    "growth",
    "business developer",
    "business development",
    "sales",
    "partnership",
  ],
  "venture-capital": ["venture", "vc", "investment", "investissement", "private equity"],
  "business-analyst": ["business analyst", "business analysis", "strategy", "stratégie", "operations"],
  "data-analyst": ["data analyst", "data", "analytics", "bi"],
  "finance-junior": ["finance", "financial", "fp&a", "m&a", "corporate finance"],
  "product-manager": ["product manager", "product owner", "product"],
};

export function trackKeywords(role: string): string[] {
  return (
    SYNONYMS[slugify(role)] ?? [
      role
        .toLowerCase()
        .replace(/\s*\(.*\)\s*/g, "")
        .trim(),
    ]
  );
}

/** True when an offer title belongs to the track. Short keywords (vc, bi) must be whole words. */
export function matchesTrack(title: string, role: string): boolean {
  const t = ` ${title.toLowerCase()} `;
  return trackKeywords(role).some((k) => (k.length <= 3 ? new RegExp(`[^a-z]${k}[^a-z]`).test(t) : t.includes(k)));
}

/** What goes on the folder cover: the role, without its parenthesis. */
export function coverText(role: string): string {
  return role.replace(/\s*\(.*\)\s*/g, "").trim();
}
