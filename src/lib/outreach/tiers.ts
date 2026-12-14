// Spontaneous targets are sorted in four tiers, from the most reachable to the best known.
// Pure: shared by the import, the filters and the UI.

export const TIERS = [
  {
    id: "emergente",
    label: "Émergentes",
    cover: "Émergentes",
    hint: "Start-up qui viennent de lever : on écrit aux fondateurs.",
  },
  {
    id: "reconnue",
    label: "Reconnues",
    cover: "Reconnues",
    hint: "Scale-up et fonds établis : Head of People ou associé.",
  },
  {
    id: "tres_connue",
    label: "Très connues",
    cover: "Très connues",
    hint: "Grands groupes : page carrière et recruteur campus.",
  },
  {
    id: "tech_labs",
    label: "Tech et labs",
    cover: "Tech & labs",
    hint: "Labs IA, deeptech et bureaux français des géants tech.",
  },
] as const;

export type TierId = (typeof TIERS)[number]["id"];

const plain = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** "Spontanées très connues", "émergentes", "Tech et labs" -> tier id. Unknown text -> null. */
export function tierFromText(input: string | null | undefined): TierId | null {
  if (!input) return null;
  const s = plain(input);
  if (/\btres[ -]?connu|\bgrands? (groupes?|comptes?)\b|\bgafam\b|\bbig ?tech\b/.test(s)) return "tres_connue";
  if (/\bemergent|\bjeunes? pousses?\b/.test(s)) return "emergente";
  // Whole words only: "Fintech" or "Collaborateurs" are not tech labs.
  if (/\btech (et|&|and) labs?\b|\blabs?\b|\bdeeptech\b/.test(s)) return "tech_labs";
  if (/\breconnu|\betablie?s?\b/.test(s)) return "reconnue";
  return null;
}

export function tierLabel(id: string | null | undefined): string {
  return TIERS.find((t) => t.id === id)?.label ?? "Sans catégorie";
}

/** Big groups rarely answer a cold email to HR: CarIn does not spend contact credits on them by default. */
export const SKIP_CONTACT_SEARCH: TierId[] = ["tres_connue"];

/** "Publié", "Probable", "Format seul" (reliability written in a spreadsheet) -> CarIn email status. */
export function emailStatusFromText(input: string | null | undefined): string | null {
  if (!input) return null;
  const s = plain(input).trim();
  // "Non vérifié", "pas valide", "invalid", "Oui/Non": says nothing reliable, keep the default.
  if (/\b(non|pas|not|no|un|in)[ -]?(verifi|valid)|\binvalid|^(oui|non|yes|no)$/.test(s)) return null;
  if (/\bverifi|\bvalid/.test(s)) return "verified";
  if (/publi|trouv|found|source/.test(s)) return "found";
  if (/probable|suppos|devin|format|guess/.test(s)) return "guessed";
  return null;
}

const FRENCH_PLACES =
  /\b(paris|bordeaux|lyon|marseille|lille|nantes|toulouse|neuilly|boulogne|la defense|pessac|merignac|libourne|levallois|issy|montpellier|rennes|grenoble|strasbourg|nice|sophia|saclay|massy|courbevoie|puteaux|enghien|gironde|ile-de-france|france)\b/;

/** Country for a city written in a list, only when it is clearly French. Otherwise unknown. */
export function countryFromLocation(location: string | null | undefined): string | null {
  return location && FRENCH_PLACES.test(plain(location)) ? "France" : null;
}

/** "A", "Priorité A", "P1", "1", "Haute", "High" -> A/B/C. Anything else -> null. */
export function parsePriority(input: string | null | undefined): "A" | "B" | "C" | null {
  if (!input) return null;
  const s = plain(input)
    .replace(/^priorite\s*/, "")
    .trim();
  if (/^(a|p?1|haute?|high|forte?|top)$/.test(s)) return "A";
  if (/^(b|p?2|moyenne?|medium|mid)$/.test(s)) return "B";
  if (/^(c|p?3|basse?|low|faible)$/.test(s)) return "C";
  return null;
}
