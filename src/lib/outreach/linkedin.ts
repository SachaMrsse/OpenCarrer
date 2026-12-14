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
): PersonHit | null {
  if (!/linkedin\.com\/in\//.test(hit.url)) return null;
  const title = hit.title.replace(/\s*[|·]\s*LinkedIn.*$/i, "").trim();
  const [name, ...rest] = title.split(/\s+[-–—|]\s+/);
  const words = (name ?? "").trim().split(/\s+/);
  if (words.length < 2 || words.length > 4 || /\d|@/.test(name)) return null;
  const headline = rest.join(" - ").trim();
  const company = plain(companyName)
    .replace(/\([^)]*\)/g, "")
    .trim();
  const where = plain(`${headline} ${hit.text ?? ""}`);
  if (!company || !where.includes(company)) return null;
  return {
    fullName: words.join(" "),
    firstName: words[0],
    lastName: words.slice(1).join(" "),
    headline: headline.slice(0, 200),
    linkedinUrl: hit.url.split("?")[0],
  };
}
