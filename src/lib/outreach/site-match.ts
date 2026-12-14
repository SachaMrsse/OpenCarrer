import { normalizeName } from "@/lib/import/mapping";

// Directories and social networks: they talk about the company, they are not its site.
const AGGREGATORS =
  /(^|\.)(linkedin|wikipedia|crunchbase|welcometothejungle|indeed|glassdoor|facebook|twitter|x|instagram|youtube|medium|github|societe|pappers|lesechos|maddyness|techcrunch|bloomberg|dealroom|pitchbook)\.[a-z.]+$/;

/** True when a search result plausibly is the company's own site, not a news page about it. */
export function siteMatches(name: string, domain: string): boolean {
  if (AGGREGATORS.test(domain)) return false;
  const words = normalizeName(name).split(" ");
  const key = words.join("").replace(/[^a-z0-9]/g, "");
  // The registrable label: "fr.mistral.ai" -> "mistral", "kyutai.org" -> "kyutai".
  const parts = domain.split(".");
  const label = parts[Math.max(0, parts.length - 2)].replace(/[^a-z0-9]/g, "");
  if (key.length < 2) return false;
  // Short names ("EY", "HP", "Axa") only match their exact label: "keyrus" is not EY.
  if (key.length < 4) return label === key;
  if (label.length < 3) return false;
  if (label.includes(key)) return true;
  // "mistral" for "Mistral AI": the label must be a long enough part of the name, from its start.
  if (key.startsWith(label) && label.length >= 4) return true;
  const first = (words[0] ?? "").replace(/[^a-z0-9]/g, "");
  return first.length >= 4 && label.startsWith(first);
}
