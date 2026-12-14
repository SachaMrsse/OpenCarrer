// Pure helpers to turn a tracking spreadsheet into applications. No I/O: unit tested.
import type { Status } from "@/lib/stats/funnel";
import { STATUS_LABELS } from "@/lib/stats/labels";
import { normalizeHeader as baseNormalize } from "./mapping";

// Apostrophes become spaces: "Date d'envoi" matches "date d envoi".
const normalizeHeader = (h: string) => baseNormalize(h.replace(/['’]/g, " "));

export type AppField =
  "company" | "title" | "kind" | "status" | "appliedAt" | "sourceUrl" | "source" | "website" | "notes";

const SYNONYMS: Record<AppField, string[]> = {
  company: ["entreprise", "societe", "company", "organisation", "boite", "employeur"],
  title: ["poste", "intitule", "titre", "job title", "title", "role", "position", "offre"],
  kind: ["type", "type de candidature", "kind", "canal type"],
  status: ["statut", "status", "etat", "etape", "stage"],
  appliedAt: ["date d envoi", "date de candidature", "envoye le", "applied", "applied at", "date"],
  sourceUrl: ["lien", "lien de l offre", "url", "link", "lien offre"],
  source: ["source", "plateforme", "platform", "canal"],
  website: ["site", "site web", "site domaine", "website", "domaine", "domain"],
  notes: ["notes", "note", "commentaire", "commentaires", "remarques", "prochaine action"],
};

export function detectAppColumns(headers: string[]): Partial<Record<AppField, number>> {
  const norm = headers.map(normalizeHeader);
  const out: Partial<Record<AppField, number>> = {};
  const used = new Set<number>();
  for (const pass of ["exact", "contains"] as const) {
    for (const field of Object.keys(SYNONYMS) as AppField[]) {
      if (out[field] !== undefined) continue;
      const i = norm.findIndex(
        (h, idx) =>
          !used.has(idx) && SYNONYMS[field].some((s) => (pass === "exact" ? h === s : s.length > 4 && h.includes(s))),
      );
      if (i >= 0) {
        out[field] = i;
        used.add(i);
      }
    }
  }
  return out;
}

const STATUS_WORDS: [string, Status][] = [
  ...(Object.entries(STATUS_LABELS) as [Status, string][]).map(([s, l]) => [normalizeHeader(l), s] as [string, Status]),
  ["envoye", "applied"],
  ["postule", "applied"],
  ["applied", "applied"],
  ["sent", "applied"],
  ["a confirmer", "to_apply"],
  ["a envoyer", "to_apply"],
  ["a postuler", "to_apply"],
  ["brouillon", "preparing"],
  ["en preparation", "preparing"],
  ["relance", "applied"],
  ["entretien technique", "technical_interview"],
  ["entretien final", "final_interview"],
  ["entretien", "interview"],
  ["interview", "interview"],
  ["test", "screening"],
  ["refus", "rejected"],
  ["refuse", "rejected"],
  ["rejected", "rejected"],
  ["sans reponse", "no_response"],
  ["pas de reponse", "no_response"],
  ["offre", "offer"],
  ["accepte", "accepted"],
  ["abandonne", "withdrawn"],
];

const TERMINAL: Status[] = ["rejected", "no_response", "withdrawn", "accepted"];

/** Maps a free-text status ("Envoyé", "Refus", "Entretien") to a CarIn status. */
export function mapStatus(raw: string): Status {
  const s = normalizeHeader(raw);
  if (!s) return "saved";
  const exact = STATUS_WORDS.find(([w]) => w === s);
  if (exact) return exact[1];
  // Outcomes beat stages: "Refus après entretien" is a rejection, not an interview.
  const outcome = STATUS_WORDS.filter(([, st]) => TERMINAL.includes(st))
    .sort((a, b) => b[0].length - a[0].length)
    .find(([w]) => s.includes(w));
  if (outcome) return outcome[1];
  // Longest phrase first so "entretien technique" wins over "entretien".
  const contains = [...STATUS_WORDS].sort((a, b) => b[0].length - a[0].length).find(([w]) => s.includes(w));
  return contains?.[1] ?? "saved";
}

export function mapKind(raw: string): "job" | "spontaneous" {
  return /spontan/i.test(raw) ? "spontaneous" : "job";
}

const MONTHS: [RegExp, number][] = [
  [/^jan/, 1],
  [/^(fe|fév)/, 2],
  [/^mar/, 3],
  [/^(av|apr)/, 4],
  [/^(mai|may)/, 5],
  [/^(juin|jun)/, 6],
  [/^(juil|jul)/, 7],
  [/^(ao|aug)/, 8],
  [/^sep/, 9],
  [/^oct/, 10],
  [/^nov/, 11],
  [/^(de|dé)/, 12],
];

function utc(y: number, m: number, d: number): Date | null {
  const date = new Date(Date.UTC(y, m - 1, d));
  // 31/02 would roll over to March: refuse dates that do not round-trip.
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d ? date : null;
}

function month(word: string): number | null {
  const w = word.toLowerCase().replace(/\./g, "");
  return MONTHS.find(([re]) => re.test(w))?.[1] ?? null;
}

/** Accepts 2026-03-01, 01/03/2026, 1/3/26, "12 nov. 2026" or "Nov 12, 2026". Returns null when unclear. */
export function parseDate(raw: string): Date | null {
  const s = raw.trim();
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return utc(+m[1], +m[2], +m[3]);
  m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/);
  if (m) return utc(m[3].length === 2 ? 2000 + +m[3] : +m[3], +m[2], +m[1]);
  m = s.match(/^(\d{1,2})(?:er)?\s+([a-zéû.]+)\s+(\d{4})$/i);
  if (m && month(m[2])) return utc(+m[3], month(m[2])!, +m[1]);
  m = s.match(/^([a-zéû.]+)\s+(\d{1,2}),?\s+(\d{4})$/i);
  if (m && month(m[1])) return utc(+m[3], month(m[1])!, +m[2]);
  return null;
}

export interface AppRow {
  company: string;
  title: string;
  kind: "job" | "spontaneous";
  status: Status;
  appliedAt: Date | null;
  /** A date was written but could not be read: never replace it with today. */
  dateUnreadable: boolean;
  sourceUrl: string;
  source: string;
  website: string;
  notes: string;
}

export function toAppRows(rows: string[][], cols: Partial<Record<AppField, number>>): AppRow[] {
  const get = (r: string[], f: AppField) => (cols[f] === undefined ? "" : (r[cols[f]!] ?? "").trim());
  return rows
    .map((r) => {
      const company = get(r, "company");
      const title = get(r, "title") || (company ? "Candidature spontanée" : "");
      const url = get(r, "sourceUrl");
      return {
        company,
        title,
        kind: mapKind(get(r, "kind")),
        status: mapStatus(get(r, "status")),
        appliedAt: parseDate(get(r, "appliedAt")),
        dateUnreadable: Boolean(get(r, "appliedAt")) && !parseDate(get(r, "appliedAt")),
        sourceUrl: /^https?:\/\//i.test(url) ? url : "",
        source: get(r, "source"),
        website: get(r, "website"),
        notes: get(r, "notes"),
      };
    })
    .filter((r) => r.company && r.title);
}
