// "What I'm looking for" and the signature's contact line, built from structured profile fields.
// Pure functions, tested.

export const SEARCH_TYPES = [
  { id: "stage", label: "Stage", fr: "un stage", en: "an internship" },
  { id: "alternance", label: "Alternance", fr: "une alternance", en: "a work-study position" },
  { id: "vie", label: "VIE", fr: "un VIE", en: "a VIE (international volunteer) position" },
  { id: "cdi", label: "CDI", fr: "un CDI", en: "a full-time position" },
  { id: "cdd", label: "CDD", fr: "un CDD", en: "a fixed-term position" },
  { id: "premier", label: "Premier emploi", fr: "un premier emploi", en: "a first job" },
  { id: "freelance", label: "Mission freelance", fr: "une mission freelance", en: "a freelance mission" },
] as const;

/** "Précision" choices, per type: stored as id, written in the mail's language. */
export const SEARCH_DETAILS: Record<string, { id: string; label: string; fr: string; en: string }[]> = {
  stage: [
    { id: "fin_etudes", label: "Fin d'études", fr: "de fin d'études", en: "end-of-studies" },
    { id: "cesure", label: "Césure (année de césure)", fr: "de césure", en: "gap-year" },
    { id: "mi_etudes", label: "Milieu d'études", fr: "de milieu d'études", en: "mid-studies" },
    { id: "debut_etudes", label: "Début d'études (découverte)", fr: "de découverte", en: "first-year" },
  ],
  alternance: [
    { id: "master", label: "Master", fr: "en master", en: "master's-level" },
    { id: "bachelor", label: "Bachelor / licence", fr: "en bachelor", en: "bachelor's-level" },
  ],
};

/** Durations that make sense for each type (French law caps an internship at 6 months). */
export const SEARCH_DURATIONS: Record<string, string[]> = {
  stage: ["2 mois", "4 mois", "6 mois"],
  alternance: ["12 mois", "24 mois", "36 mois"],
  vie: ["6 mois", "12 mois", "18 mois", "24 mois"],
  cdd: ["3 mois", "6 mois", "12 mois"],
  freelance: ["1 mois", "3 mois", "6 mois"],
};

/** Old free-text details ("de fin d'études") map to their choice; anything else stays as typed. */
export function detailFor(type: string | null | undefined, detail: string | null | undefined) {
  const d = detail?.trim();
  if (!d) return null;
  const list = SEARCH_DETAILS[type ?? ""] ?? [];
  return list.find((x) => x.id === d || x.fr === d || x.label.toLowerCase() === d.toLowerCase()) ?? null;
}

export const SIGNATURE_FIELDS = [
  { id: "phone", label: "Téléphone" },
  { id: "email", label: "Email" },
  { id: "linkedin", label: "LinkedIn" },
  { id: "website", label: "Site" },
] as const;

const FR_MONTHS = [
  "janvier",
  "février",
  "mars",
  "avril",
  "mai",
  "juin",
  "juillet",
  "août",
  "septembre",
  "octobre",
  "novembre",
  "décembre",
];
const EN_MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export interface SearchParts {
  type?: string | null;
  detail?: string | null;
  start?: string | null; // "YYYY-MM"
  duration?: string | null; // "6 mois"
}

/** "un stage de fin d'études de 6 mois à partir de mars 2027". Empty when no type. */
export function searchSentence(p: SearchParts, lang: "fr" | "en" = "fr"): string {
  const t = SEARCH_TYPES.find((x) => x.id === p.type);
  if (!t) return "";
  const out: string[] = [lang === "fr" ? t.fr : t.en];
  const detail = detailFor(p.type, p.detail);
  if (detail && lang === "en") {
    // English puts it before the noun: "an end-of-studies internship".
    const noun = t.en.replace(/^an? /, "");
    out[0] = `${/^[aeiou]/i.test(detail.en) ? "an" : "a"} ${detail.en} ${noun}`;
  } else if (detail) out.push(detail.fr);
  else if (p.detail?.trim()) out.push(p.detail.trim());
  const d = p.duration?.trim();
  if (d) {
    const en = d.replace(/mois/, "months").replace(/^1 months/, "1 month");
    out.push(lang === "fr" ? (/^[aeiouyéh]/i.test(d) ? `d'${d}` : `de ${d}`) : `of ${en}`);
  }
  const m = /^(\d{4})-(\d{2})$/.exec(p.start ?? "");
  if (m) {
    const i = Number(m[2]) - 1;
    out.push(
      lang === "fr"
        ? `à partir ${/^[ao]/.test(FR_MONTHS[i]) ? "d'" : "de "}${FR_MONTHS[i]} ${m[1]}`
        : `starting ${EN_MONTHS[i]} ${m[1]}`,
    );
  }
  return out.join(" ").replace(/d' /g, "d'");
}

const bare = (url: string) => url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/+$/, "");

/** "06 12 34 56 78 (WhatsApp) · linkedin.com/in/x · x.com", in the order of SIGNATURE_FIELDS. */
export function contactLine(
  p: {
    phone?: string | null;
    phoneKind?: string | null;
    email?: string | null;
    linkedinUrl?: string | null;
    websiteUrl?: string | null;
  },
  fields: readonly string[],
): string {
  const parts: Record<string, string | null> = {
    phone: p.phone
      ? `${p.phone.replace(/\s*\(whatsapp\)\s*/i, "").trim()}${p.phoneKind === "whatsapp" ? " (WhatsApp)" : ""}`
      : null,
    email: p.email ?? null,
    linkedin: p.linkedinUrl ? bare(p.linkedinUrl) : null,
    website: p.websiteUrl ? bare(p.websiteUrl) : null,
  };
  return SIGNATURE_FIELDS.filter((f) => fields.includes(f.id))
    .map((f) => parts[f.id])
    .filter(Boolean)
    .join(" · ");
}

/** Best guess of the parts from an old free-text sentence, to prefill the form once. */
export function guessSearchParts(text: string | null | undefined): SearchParts {
  const s = (text ?? "").toLowerCase();
  if (!s) return {};
  const type = SEARCH_TYPES.find((t) => s.includes(t.id) || s.includes(t.label.toLowerCase()))?.id ?? null;
  const duration = /(\d+\s*(?:mois|ans?|semaines?|months?|years?))/.exec(s)?.[1] ?? null;
  const mi = FR_MONTHS.findIndex((m) => s.includes(m));
  const year = /(20\d\d)/.exec(s)?.[1];
  const start = mi >= 0 && year ? `${year}-${String(mi + 1).padStart(2, "0")}` : null;
  const detail = /de fin d.études/.exec(s)?.[0] ?? null;
  return { type, detail, start, duration };
}
