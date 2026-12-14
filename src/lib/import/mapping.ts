// Pure helpers to turn a spreadsheet into contact rows. No I/O: unit tested.
import { emailStatusFromText, parsePriority, tierFromText, type TierId } from "@/lib/outreach/tiers";

export const IMPORT_FIELDS = [
  { key: "fullName", label: "Nom complet" },
  { key: "firstName", label: "Prénom" },
  { key: "lastName", label: "Nom" },
  { key: "email", label: "Email" },
  { key: "title", label: "Poste" },
  { key: "company", label: "Entreprise" },
  { key: "website", label: "Site / domaine" },
  { key: "linkedinUrl", label: "LinkedIn" },
  { key: "sector", label: "Secteur" },
  { key: "location", label: "Ville" },
  { key: "country", label: "Pays" },
  { key: "tier", label: "Catégorie (émergente, reconnue…)" },
  { key: "target", label: "Cible (GTM, VC…)" },
  { key: "priority", label: "Priorité" },
  { key: "score", label: "Score" },
  { key: "emailReliability", label: "Fiabilité du mail" },
  { key: "description", label: "Activité" },
  { key: "signal", label: "Signal récent" },
  { key: "angle", label: "Angle d'approche" },
  { key: "notes", label: "Notes" },
] as const;

export type ImportField = (typeof IMPORT_FIELDS)[number]["key"];
export type ColumnMapping = Partial<Record<ImportField, number>>;

const SYNONYMS: Record<ImportField, string[]> = {
  fullName: [
    "nom complet",
    "full name",
    "fullname",
    "name",
    "contact",
    "personne",
    "nom et prenom",
    "prenom nom",
    "decideur",
    "dirigeant",
    "interlocuteur",
    "destinataire",
  ],
  firstName: ["prenom", "first name", "firstname", "given name"],
  lastName: ["nom", "last name", "lastname", "surname", "nom de famille", "family name"],
  email: ["email", "e-mail", "mail", "adresse email", "adresse mail", "courriel", "email address"],
  title: ["poste", "titre", "fonction", "title", "job title", "role", "position"],
  company: ["entreprise", "societe", "company", "organisation", "organization", "boite", "employeur", "company name"],
  website: ["site", "site web", "website", "url", "domaine", "domain", "site internet"],
  linkedinUrl: ["linkedin", "profil linkedin", "linkedin url", "url linkedin", "linkedin profile"],
  sector: ["secteur", "sector", "industrie", "industry", "domaine d activite", "categorie", "category"],
  location: ["ville", "city", "localisation", "location", "lieu", "bureau", "bureaux"],
  country: ["pays", "country"],
  // "Onglet" is added by the parser: the tab a row comes from ("Spontanées émergentes").
  tier: ["onglet", "niveau", "tier", "notoriete", "type d entreprise"],
  target: ["cible", "target", "track", "filiere", "parcours vise"],
  priority: ["priorite", "priority"],
  score: ["score", "score /100", "score 100", "note /100"],
  emailReliability: [
    "fiabilite du mail",
    "fiabilite",
    "statut email",
    "email status",
    "mail verifie ?",
    "mail verifie",
  ],
  description: ["description", "pourquoi elle", "activite", "about"],
  signal: ["signal verifie", "signal", "actualite", "news"],
  angle: ["angle d approche", "angle", "approche", "pitch"],
  notes: ["notes", "note", "commentaire", "commentaires", "comments", "remarques"],
};

export function normalizeHeader(h: string): string {
  return h
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[_.\-'’]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// For "contains" matching, most specific fields first: "Contact email" is an email,
// "Company website" is a website, not a name or a company.
const CONTAINS_ORDER: ImportField[] = [
  "email",
  "linkedinUrl",
  "website",
  "firstName",
  "lastName",
  "title",
  "emailReliability",
  "sector",
  "location",
  "country",
  "priority",
  "angle",
  "notes",
  "company",
  "fullName",
];
// Too generic to be trusted inside a longer header.
const EXACT_ONLY = new Set([
  "contact",
  "name",
  "nom",
  "mail",
  "url",
  "site",
  "role",
  "signal",
  "score",
  "cible",
  "angle",
]);

/** Guesses which column holds which field from the header row. */
export function detectColumns(headers: string[]): ColumnMapping {
  const normalized = headers.map((h) => normalizeHeader(h).replace(/\be mail\b/g, "email"));
  const mapping: ColumnMapping = {};
  const used = new Set<number>();
  // Exact matches first, then "contains" matches, so "nom" does not steal "nom complet".
  for (const pass of ["exact", "contains"] as const) {
    const fields = pass === "exact" ? (Object.keys(SYNONYMS) as ImportField[]) : CONTAINS_ORDER;
    for (const field of fields) {
      if (mapping[field] !== undefined) continue;
      const idx = normalized.findIndex(
        (h, i) =>
          !used.has(i) &&
          SYNONYMS[field].some((s) =>
            pass === "exact" ? h === s : !EXACT_ONLY.has(s) && s.length > 3 && h.includes(s),
          ),
      );
      if (idx >= 0) {
        mapping[field] = idx;
        used.add(idx);
      }
    }
  }
  return mapping;
}

// Personal mailbox providers: their domain says nothing about the employer.
const GENERIC_DOMAINS = new Set([
  "gmail.com",
  "googlemail.com",
  "outlook.com",
  "outlook.fr",
  "hotmail.com",
  "hotmail.fr",
  "live.com",
  "live.fr",
  "yahoo.com",
  "yahoo.fr",
  "icloud.com",
  "me.com",
  "proton.me",
  "protonmail.com",
  "orange.fr",
  "free.fr",
  "sfr.fr",
  "laposte.net",
  "wanadoo.fr",
  "aol.com",
  "gmx.com",
  "gmx.fr",
]);

export function normalizeDomain(input: string | null | undefined): string | null {
  if (!input) return null;
  let s = input.trim().toLowerCase();
  if (!s) return null;
  if (s.includes("@")) s = s.split("@").pop()!;
  s = s
    .replace(/^[a-z]+:\/\//, "")
    .replace(/^www\./, "")
    .split(/[/?#:]/)[0];
  return /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(s) ? s : null;
}

export function companyDomainFromEmail(email: string | null): string | null {
  const d = normalizeDomain(email);
  return d && !GENERIC_DOMAINS.has(d) ? d : null;
}

export function normalizeEmail(input: string | null | undefined): string | null {
  const s =
    input
      ?.trim()
      .toLowerCase()
      .replace(/^mailto:/, "") ?? "";
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s) ? s : null;
}

export function normalizeLinkedin(input: string | null | undefined): string | null {
  const s = input?.trim() ?? "";
  const m = s.match(/linkedin\.com\/in\/([^/?#\s]+)/i);
  return m ? `https://www.linkedin.com/in/${m[1].toLowerCase()}` : null;
}

export function normalizeName(input: string): string {
  return input.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
}

export interface ImportRow {
  line: number;
  fullName: string;
  email: string | null;
  title: string | null;
  company: string | null;
  companyDomain: string | null;
  linkedinUrl: string | null;
  sector: string | null;
  location: string | null;
  country: string | null;
  tier: TierId | null;
  target: string | null;
  priority: string | null;
  score: number | null;
  /** CarIn email status read from a reliability column ("Probable" -> guessed). */
  emailStatus: string | null;
  description: string | null;
  /** Notes of the row (about the person when there is one). */
  notes: string | null;
  /** About the company: recent signal and approach angle. */
  companyNotes: string | null;
}

/** "À identifier", "n/a", "?", "-": a to-do written in the cell, not a value. */
export function isPlaceholder(v: string): boolean {
  return /^(a|à) (identifier|trouver|chercher|rechercher|confirmer|verifier|vérifier|completer|compléter)\b|^(n\/?a|tbd|todo|inconnu|aucun|none|null|[-–—?.]+)$/i.test(
    v.trim(),
  );
}

function toScore(v: string | null): number | null {
  const n = v ? Math.round(Number(v.replace(",", "."))) : NaN;
  return Number.isFinite(n) && n >= 0 && n <= 100 ? n : null;
}

export function toImportRows(rows: string[][], mapping: ColumnMapping, firstLine = 2): ImportRow[] {
  const get = (row: string[], f: ImportField) => {
    const i = mapping[f];
    const v = i === undefined ? "" : (row[i] ?? "").toString().trim();
    return v && !isPlaceholder(v) ? v : null;
  };
  return rows.map((row, i) => {
    const email = normalizeEmail(get(row, "email"));
    const fullName =
      get(row, "fullName") ?? ([get(row, "firstName"), get(row, "lastName")].filter(Boolean).join(" ") || null) ?? "";
    return {
      line: firstLine + i,
      fullName: fullName ?? "",
      email,
      title: get(row, "title"),
      company: get(row, "company"),
      companyDomain: normalizeDomain(get(row, "website")) ?? companyDomainFromEmail(email),
      linkedinUrl: normalizeLinkedin(get(row, "linkedinUrl")),
      sector: get(row, "sector"),
      location: get(row, "location"),
      country: get(row, "country"),
      tier: tierFromText(get(row, "tier")),
      target: get(row, "target"),
      priority: parsePriority(get(row, "priority")),
      score: toScore(get(row, "score")),
      emailStatus: email ? emailStatusFromText(get(row, "emailReliability")) : null,
      description: get(row, "description"),
      notes: get(row, "notes"),
      companyNotes:
        [get(row, "signal") && `Signal : ${get(row, "signal")}`, get(row, "angle") && `Angle : ${get(row, "angle")}`]
          .filter(Boolean)
          .join("\n") || null,
    };
  });
}

export interface KnownData {
  emails: Set<string>;
  linkedins: Set<string>;
  /** normalizeName(fullName) + "|" + normalizeName(company) */
  nameCompany: Set<string>;
  /** normalizeName(company name) and company domains already in CarIn. */
  companies?: Set<string>;
}

export type RowVerdict =
  { status: "new" } | { status: "duplicate"; reason: string } | { status: "invalid"; reason: string };

/** Classifies each row against what is already in CarIn and earlier rows of the same file. */
export function classifyRows(rows: ImportRow[], known: KnownData, opts: { companyOnly?: boolean } = {}): RowVerdict[] {
  const seen: KnownData = {
    emails: new Set(known.emails),
    linkedins: new Set(known.linkedins),
    nameCompany: new Set(known.nameCompany),
  };
  const companies = new Set(known.companies);
  return rows.map((r) => {
    if (!r.fullName && !r.email) {
      // A target list may name only the company: it becomes a company to prospect.
      if (!opts.companyOnly || !(r.company || r.companyDomain)) return { status: "invalid", reason: "Ni nom ni email" };
      const keys = [r.company && normalizeName(r.company), r.companyDomain].filter(Boolean) as string[];
      if (keys.some((k) => companies.has(k))) return { status: "duplicate", reason: "Entreprise déjà connue" };
      keys.forEach((k) => companies.add(k));
      return { status: "new" };
    }
    const nc = r.fullName && r.company ? `${normalizeName(r.fullName)}|${normalizeName(r.company)}` : null;
    if (r.email && seen.emails.has(r.email)) return { status: "duplicate", reason: "Email déjà connu" };
    if (r.linkedinUrl && seen.linkedins.has(r.linkedinUrl))
      return { status: "duplicate", reason: "LinkedIn déjà connu" };
    if (nc && seen.nameCompany.has(nc)) return { status: "duplicate", reason: "Même nom et entreprise" };
    if (r.email) seen.emails.add(r.email);
    if (r.linkedinUrl) seen.linkedins.add(r.linkedinUrl);
    if (nc) seen.nameCompany.add(nc);
    return { status: "new" };
  });
}
