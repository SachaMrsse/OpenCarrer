// Pure helpers for the spontaneous targets table. Unit tested.
import type { Status } from "@/lib/stats/funnel";

export interface TargetContact {
  fullName: string;
  title: string | null;
  email: string | null;
  emailStatus: string;
  linkedinUrl: string | null;
  confidence: number | null;
}

// Which address to show first: the most trustworthy one.
const RANK: Record<string, number> = { verified: 0, provided: 1, found: 2, guessed: 3, unknown: 4, invalid: 5 };

/** The decision-maker shown on the line: has an email first, then the most reliable, then Hunter's confidence. */
export function pickDecisionMaker<T extends TargetContact>(list: T[]): T | null {
  if (list.length === 0) return null;
  return [...list].sort(
    (a, b) =>
      Number(!a.email) - Number(!b.email) ||
      (RANK[a.emailStatus] ?? 9) - (RANK[b.emailStatus] ?? 9) ||
      (b.confidence ?? 0) - (a.confidence ?? 0) ||
      Number(!a.fullName.includes(" ")) - Number(!b.fullName.includes(" ")),
  )[0];
}

export const FOLLOW_UP_DAYS = 7;

/**
 * Follow-up date: 7 days after sending, while no answer came back.
 * Before sending or once answered, there is nothing to follow up.
 */
export function followUpDate(status: Status | null, sentAt: Date | null): Date | null {
  if (status !== "applied" || !sentAt) return null;
  return new Date(sentAt.getTime() + FOLLOW_UP_DAYS * 864e5);
}

export interface TargetFilters {
  tier?: string;
  country?: string;
  target?: string;
  priority?: string;
  mail?: "with" | "without";
  q?: string;
}

export function matchesFilters(
  t: {
    tier: string | null;
    country: string | null;
    target: string | null;
    priority: string | null;
    name: string;
    contact: TargetContact | null;
  },
  f: TargetFilters,
): boolean {
  if (f.tier && (t.tier ?? "none") !== f.tier) return false;
  if (f.country && t.country !== f.country) return false;
  if (f.target && t.target !== f.target) return false;
  if (f.priority && t.priority !== f.priority) return false;
  if (f.mail === "with" && !t.contact?.email) return false;
  if (f.mail === "without" && t.contact?.email) return false;
  if (f.q) {
    const q = f.q.toLowerCase();
    const hay = [t.name, t.contact?.fullName, t.contact?.title, t.contact?.email].join(" ").toLowerCase();
    if (!hay.includes(q)) return false;
  }
  return true;
}
