// Reads people search results (Exa "people" category) into name and headline. Pure, tested.

export interface PersonHit {
  fullName: string;
  firstName: string;
  lastName: string;
  headline: string;
  linkedinUrl: string;
}

const plain = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/**
 * "Marie Dupont - Talent Acquisition Manager - Qonto | LinkedIn" -> Marie Dupont, headline.
 * Kept only for a linkedin.com/in profile that names the company, so a namesake elsewhere is ignored.
 */
export function parsePersonHit(
  hit: { title: string; url: string; text?: string },
  companyName: string,
  /** false: a known person is searched by name, the company need not appear (old job, other spelling). */
  requireCompany = true,
): PersonHit | null {
  if (!/linkedin\.com\/in\//.test(hit.url)) return null;
  const title = hit.title.replace(/\s*[|·]\s*LinkedIn.*$/i, "").trim();
  const [name, ...rest] = title.split(/\s+[-–—|]\s+/);
  const words = (name ?? "").trim().split(/\s+/);
  if (words.length < 2 || words.length > 4 || /\d|@/.test(name)) return null;
  // Newer Exa results give only the name as title; the headline is the line after it in the
  // text: "# Terence Mahier  Co-founder @ VirtualBrain - AI for Consulting  Paris, France (FR) ...".
  const headline = (rest.join(" - ").trim() || headlineFromText(hit.text ?? "", name ?? "")).trim();
  if (requireCompany && !mentionsCompany(`${headline} ${(hit.text ?? "").slice(0, 600)}`, companyName, name ?? ""))
    return null;
  return {
    fullName: words.join(" "),
    firstName: words[0],
    lastName: words.slice(1).join(" "),
    headline: headline.slice(0, 200),
    linkedinUrl: hit.url.split("?")[0],
  };
}

/** The headline in an Exa people text: the chunk right after "# Name". */
function headlineFromText(text: string, name: string): string {
  const parts = text
    .replace(/^#\s*/, "")
    .split(/\s{2,}|\n+/)
    .map((x) => x.trim())
    .filter(Boolean);
  if (parts.length < 2 || plain(parts[0]) !== plain(name.trim())) return "";
  return parts[1].startsWith("#") ? "" : parts[1];
}

/** Words that keep the same company after its name: "Giskard AI", "XAnge Venture", "Oaklins France". */
const SAME_COMPANY =
  /^(at|in|of|the|ai|group|groupe|inc|corp|sas|sa|se|labs?|hq|global|international|europe|emea|apac|france|germany|uk|us|usa|spain|es|fr|de|netherlands|italy|paris|london|vc|ventures?|capital|partners|asset|management|deepmind)$/i;

const words = (s: string) =>
  plain(s)
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Does this profile text really name the company? The person's own name is ignored ("Nitin
 * Kindo" is not at Kindo), the name must be a whole word ("Zipp" is not "ZippLegal"), and a short
 * one-word name followed by another capitalised word is another company ("Orah Conseil", "Zato SpA").
 */
export function mentionsCompany(text: string, companyName: string, personName: string): boolean {
  const company = words(companyName.replace(/\([^)]*\)/g, ""));
  if (!company) return false;
  const person = words(personName);
  let where = ` ${words(text)} `;
  if (person) where = where.split(` ${person} `).join(" ");
  // "VirtualBrain" written "Virtual Brain" (or the reverse): only for long names, never ambiguous.
  const squash = (s: string) => s.replace(/\s/g, "");
  const found =
    where.includes(` ${company} `) ||
    ((squash(company).length >= 8 || company.includes(" ")) && squash(where).includes(squash(company)));
  if (!found) return false;
  if (company.includes(" ") || company.length > 8) return true;
  // Punctuation stays: "Ideally | Board" is a separator, "Orah Conseil" is one name.
  const raw = text.normalize("NFD").replace(/\p{M}/gu, "");
  const rawName = companyName
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^\p{L}\p{N}]/gu, "");
  const all = [
    ...raw.matchAll(new RegExp(`(?:^|[^\\p{L}\\p{N}])${escape(rawName)}(?![\\p{L}\\p{N}])( +\\S+)?`, "giu")),
  ];
  // At least one mention that is not glued to another proper noun.
  return all.some((m) => {
    const next = m[1]?.trim().replace(/[^\p{L}]/gu, "") ?? "";
    return !next || !/^\p{Lu}/u.test(next) || SAME_COMPANY.test(next);
  });
}
