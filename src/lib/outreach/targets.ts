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

/**
 * Who should receive a spontaneous application, from the title: 0 talent acquisition and
 * recruiters, 1 HR heads (DRH, Head of People), 2 other HR, 3 founders and executives,
 * 4 everyone else.
 */
export function roleRank(title: string | null | undefined): number {
  const t = (title ?? "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  if (!t) return 4;
  if (/talent|recrut|recruit|sourcing|campus|acquisition des talents/.test(t)) return 0;
  if (
    /\bdrh\b|head of (people|hr|human)|chief people|people director|(hr|people) director|directeur.*(ressources humaines|rh)|directrice.*(ressources humaines|rh)|vp (people|hr)|cpo\b/.test(
      t,
    )
  )
    return 1;
  if (/\brh\b|\bhr\b|ressources humaines|human resources|people|hrbp|charge.* rh/.test(t)) return 2;
  if (
    /founder|fondat|\bceo\b|\bcoo\b|managing (director|partner)|directeur general|president|\bpartner\b|associe/.test(t)
  )
    return 3;
  return 4;
}

const usable = (c: TargetContact) => Boolean(c.email) && c.emailStatus !== "invalid";

/** The person to write to: someone with a usable email, talent acquisition and HR first, then the most reliable address. */
export function pickDecisionMaker<T extends TargetContact>(list: T[]): T | null {
  if (list.length === 0) return null;
  return [...list].sort(
    (a, b) =>
      Number(!usable(a)) - Number(!usable(b)) ||
      roleRank(a.title) - roleRank(b.title) ||
      (RANK[a.emailStatus] ?? 9) - (RANK[b.emailStatus] ?? 9) ||
      (b.confidence ?? 0) - (a.confidence ?? 0) ||
      Number(!a.fullName.includes(" ")) - Number(!b.fullName.includes(" ")),
  )[0];
}

const FOLLOW_UP_DAYS = 7;
/** Sent this many days ago with nothing since: counted as "Sans réponse" (a later reply moves it back). */
export const NO_RESPONSE_DAYS = 30;
/** Days without an answer after which a follow-up email makes sense. */
export const RELANCE_DAYS = 10;

/**
 * Follow-up date: 7 days after sending, while no answer came back.
 * Before sending or once answered, there is nothing to follow up.
 */
export function followUpDate(status: Status | null, sentAt: Date | null): Date | null {
  if (status !== "applied" || !sentAt) return null;
  return new Date(sentAt.getTime() + FOLLOW_UP_DAYS * 864e5);
}

/** Where a company stands in the flow: 1 find people, 2 find the email, 3 write, 4 sent. */
export type Stage = "find" | "people" | "ready" | "sent";

const NOT_SENT_YET = ["discovered", "saved", "to_apply", "preparing"];

export function stageOf(t: {
  people: number;
  contact: TargetContact | null;
  application: { status: string } | null;
  /** An email waiting for its sending slot counts as sent: nothing left to do. */
  scheduledAt?: Date | null;
}): Stage {
  if (t.scheduledAt) return "sent";
  if (t.application && !NOT_SENT_YET.includes(t.application.status)) return "sent";
  if (t.contact && usable(t.contact)) return "ready";
  if (t.people > 0) return "people";
  return "find";
}

export interface TargetFilters {
  /** core = only "Cœur" companies, or one stage of the flow. */
  show?: "core" | Stage;
  /** Only "Cœur" companies (combines with a stage). */
  core?: boolean;
  tier?: string;
  country?: string;
  sector?: string;
  target?: string;
  priority?: string;
  mail?: "with" | "without";
  q?: string;
}

export function matchesFilters(
  t: {
    isCore?: boolean;
    people?: number;
    application?: { status: string } | null;
    scheduledAt?: Date | null;
    tier: string | null;
    country: string | null;
    sector?: string | null;
    target: string | null;
    priority: string | null;
    name: string;
    contact: TargetContact | null;
  },
  f: TargetFilters,
): boolean {
  if ((f.core || f.show === "core") && !t.isCore) return false;
  if (
    f.show &&
    f.show !== "core" &&
    stageOf({
      people: t.people ?? 0,
      contact: t.contact,
      application: t.application ?? null,
      scheduledAt: t.scheduledAt,
    }) !== f.show
  )
    return false;
  if (f.tier && (t.tier ?? "none") !== f.tier) return false;
  if (f.country && t.country !== f.country) return false;
  if (f.sector && (t.sector ?? "").toLowerCase() !== f.sector.toLowerCase()) return false;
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
