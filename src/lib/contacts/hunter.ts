import "server-only";

// Hunter.io API v2 (https://hunter.io/api-documentation/v2).
// Costs: a domain search with results = 1 search (or 1 credit per address on some plans), a verification = 0.5 credit, /account is free.
const BASE = "https://api.hunter.io/v2";

export class HunterError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

async function call<T>(apiKey: string, path: string, params: Record<string, string | number | undefined>) {
  const url = new URL(`${BASE}/${path}`);
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== "") url.searchParams.set(k, String(v));
  // Key in a header, never in the URL (URLs end up in logs).
  const res = await fetch(url, { headers: { "X-API-KEY": apiKey }, signal: AbortSignal.timeout(30_000) });
  if (res.status === 202) throw new HunterError("Vérification en cours chez Hunter, réessaie dans un instant.", 202);
  const json = (await res.json().catch(() => ({}))) as { data?: T; errors?: { details?: string }[] };
  if (!res.ok) {
    const detail = json.errors?.[0]?.details;
    const msg =
      res.status === 401
        ? "Hunter a refusé la clé."
        : res.status === 429
          ? "Quota Hunter épuisé pour ce mois."
          : res.status === 403
            ? "Trop de requêtes Hunter, réessaie dans une minute."
            : `Hunter : ${detail ?? `HTTP ${res.status}`}`;
    throw new HunterError(msg, res.status);
  }
  return json.data as T;
}

export interface HunterAccount {
  plan_name: string;
  reset_date: string;
  requests: {
    searches: { used: number; available: number };
    verifications: { used: number; available: number };
    credits?: { used: number; available: number };
  };
}

export function hunterAccount(apiKey: string) {
  return call<HunterAccount>(apiKey, "account", {});
}

export interface HunterEmail {
  value: string;
  type: "personal" | "generic";
  provenance?: "found" | "inferred";
  confidence: number;
  first_name: string | null;
  last_name: string | null;
  position: string | null;
  seniority: string | null;
  department: string | null;
  linkedin: string | null;
  sources: { domain: string; uri: string; extracted_on: string; still_on_page: boolean }[];
  verification: { date: string | null; status: string | null } | null;
}

export interface DomainSearchResult {
  /** Domain Hunter resolved (null when a company name matched nothing). */
  domain?: string | null;
  organization: string | null;
  pattern: string | null;
  emails: HunterEmail[];
}

/** Departments worth contacting for an application, most relevant first. */
export const OUTREACH_DEPARTMENTS = ["hr", "executive", "management"] as const;

/**
 * Search by domain or, when the site is unknown, by company name (Hunter then finds the domain).
 * Hunter only charges searches that return at least one address, and on some plans per address
 * shown: keep `limit` small.
 */
export function domainSearch(
  apiKey: string,
  target: { domain?: string | null; company?: string | null },
  opts: { department?: string; seniority?: string; limit?: number } = {},
) {
  return call<DomainSearchResult>(apiKey, "domain-search", {
    domain: target.domain ?? undefined,
    company: target.domain ? undefined : (target.company ?? undefined),
    type: "personal",
    department: opts.department,
    seniority: opts.seniority,
    limit: opts.limit ?? 10,
  });
}

export interface VerifierResult {
  status: "valid" | "invalid" | "accept_all" | "webmail" | "disposable" | "unknown";
  score: number;
}

export function verifyAddress(apiKey: string, email: string) {
  return call<VerifierResult>(apiKey, "email-verifier", { email });
}

/**
 * Maps a Hunter result to CarIn email statuses. Only a "valid" verification
 * makes an address "verified"; an inferred (pattern-based) address stays "guessed".
 */
export function emailStatusFromHunter(e: Pick<HunterEmail, "provenance" | "verification">) {
  if (e.verification?.status === "valid") return "verified";
  if (e.verification?.status === "invalid") return "invalid";
  if (e.provenance === "inferred") return "guessed";
  return "found";
}

export function emailStatusFromVerifier(status: VerifierResult["status"], previous: string) {
  if (status === "valid") return "verified";
  if (status === "invalid") return "invalid";
  return previous === "verified" ? "found" : previous;
}

export interface EmailFinderResult {
  email: string | null;
  score: number | null;
  position: string | null;
  linkedin_url: string | null;
  verification: { date: string | null; status: string | null } | null;
}

/** One named person's address (Hunter charges 1 credit only when it finds one). */
export function emailFinder(apiKey: string, p: { domain: string; firstName: string; lastName: string }) {
  return call<EmailFinderResult>(apiKey, "email-finder", {
    domain: p.domain,
    first_name: p.firstName,
    last_name: p.lastName,
  });
}
