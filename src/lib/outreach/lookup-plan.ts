// How Robin gets an email address, cheapest first. Pure functions, tested.
//
// 1. The company's address format is known (learned from one real address): apply it, free.
// 2. The company is "Cœur" and Hunter credits are left this month: one Email Finder call.
//    The address it returns teaches the format, so every colleague after that is free.
// 3. Otherwise: no paid call. The person keeps their LinkedIn, the email waits for a format.

export type LookupStep = "pattern" | "hunter" | "wait";

export interface LookupInput {
  hasPattern: boolean;
  hasDomain: boolean;
  isCore: boolean;
  hunterConnected: boolean;
  /** Hunter credits left this month (null = unknown: the account call failed). */
  hunterLeft: number | null;
}

export function planEmailLookup(i: LookupInput): { step: LookupStep; reason: string } {
  if (i.hasPattern && i.hasDomain) return { step: "pattern", reason: "Format de l'entreprise connu" };
  if (!i.hasDomain) return { step: "wait", reason: "Site de l'entreprise inconnu" };
  if (!i.hunterConnected) return { step: "wait", reason: "Hunter non connecté" };
  if (!i.isCore) return { step: "wait", reason: "Hunter réservé aux entreprises Cœur" };
  if (i.hunterLeft !== null && i.hunterLeft <= 0) return { step: "wait", reason: "Crédits Hunter du mois épuisés" };
  return { step: "hunter", reason: "Entreprise Cœur : 1 crédit Hunter" };
}

/** Who to look for on LinkedIn. */
export type PeopleTarget = "talent" | "partners" | "investment" | "leads";

export const PEOPLE_TARGETS: { id: PeopleTarget; label: string; hint: string; words: string }[] = [
  {
    id: "talent",
    label: "Recrutement et RH",
    hint: "Talent acquisition, chargés de recrutement, DRH. Leur métier est de lire ta candidature.",
    words: "talent acquisition, recruiter, head of people, HR",
  },
  {
    id: "partners",
    label: "Partners et fondateurs",
    hint: "Ceux qui décident. Idéal dans un fonds ou une startup de moins de 50 personnes.",
    words: "partner, founder, managing director",
  },
  {
    id: "investment",
    label: "Équipe d'investissement",
    hint: "Principals, associates, analysts : ceux avec qui tu travaillerais en VC ou en M&A.",
    words: "principal, investment associate, investment manager, analyst",
  },
  {
    id: "leads",
    label: "Responsables d'équipe",
    hint: "Heads of, directeurs, VP du métier que tu vises : ils savent s'ils ont besoin de quelqu'un.",
    words: "head of, director, VP",
  },
];

export const isPeopleTarget = (x: unknown): x is PeopleTarget => PEOPLE_TARGETS.some((t) => t.id === x);

/** One Exa people search for all the chosen kinds of people at once. */
export function peopleQuery(company: string, targets: PeopleTarget[]): string {
  const chosen = PEOPLE_TARGETS.filter((t) => targets.includes(t.id));
  const words = (chosen.length ? chosen : PEOPLE_TARGETS.slice(0, 2)).map((t) => t.words).join(", ");
  return `${company} ${words}`;
}

const plain = (s: string | null | undefined) => (s ?? "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const INVESTMENT =
  /\bprincipal\b|investment (associate|manager|director|analyst)|\bassociate\b|\banalyst\b|charge.? d.?affaires|venture|\bvc\b/;
const LEADS = /head of|\bdirector\b|directeur|directrice|\bvp\b|vice president|\blead\b|responsable/;

/**
 * Does this LinkedIn headline match one of the chosen kinds of people? `rank` is roleRank():
 * 0-2 recruiting and HR, 3 partners and founders, 4 anything else.
 */
export function matchesTargets(headline: string | null | undefined, rank: number, targets: PeopleTarget[]) {
  const t = targets.length ? targets : (["talent", "partners"] as PeopleTarget[]);
  const h = plain(headline);
  return (
    (t.includes("talent") && rank <= 2) ||
    (t.includes("partners") && rank === 3) ||
    (t.includes("investment") && INVESTMENT.test(h)) ||
    (t.includes("leads") && rank === 4 && LEADS.test(h))
  );
}

/** Hunter's account call, read as credits used and left this month. */
export function hunterCredits(account: {
  requests: { searches: { used: number; available: number }; credits?: { used: number; available: number } };
}) {
  const r = account.requests.credits ?? account.requests.searches;
  return { used: r.used, available: r.available, left: Math.max(0, r.available - r.used) };
}
