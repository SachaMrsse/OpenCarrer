import type { Status } from "./funnel";

/** Every status, in pipeline order. Lives here (not in a client component) so server code can use it. */
export const STATUS_ORDER: Status[] = [
  "discovered",
  "saved",
  "to_apply",
  "preparing",
  "applied",
  "screening",
  "interview",
  "technical_interview",
  "final_interview",
  "team_matching",
  "offer",
  "accepted",
  "declined",
  "rejected",
  "withdrawn",
  "no_response",
];

export const STATUS_LABELS: Record<Status, string> = {
  discovered: "Découverte",
  saved: "Sauvegardée",
  to_apply: "À postuler",
  preparing: "En préparation",
  applied: "Envoyée",
  screening: "Pré-qualification",
  interview: "Entretien",
  technical_interview: "Entretien technique",
  final_interview: "Entretien final",
  team_matching: "Team matching",
  offer: "Offre",
  accepted: "Acceptée",
  declined: "Déclinée",
  rejected: "Refusée",
  withdrawn: "Retirée",
  no_response: "Sans réponse",
};

export type Tone = "primary" | "success" | "neutral" | "danger" | "warning";

export const NODE_TONES: Record<string, Tone> = {
  applications: "primary",
  interviews: "primary",
  technical: "primary",
  final: "primary",
  team_matching: "primary",
  offers: "success",
  accepted: "success",
  pending: "neutral",
  no_response: "neutral",
  in_progress: "neutral",
  offer_pending: "neutral",
  declined: "neutral",
  rejected_early: "danger",
  rejected_late: "danger",
  offer_withdrawn: "danger",
  withdrawn_early: "warning",
  withdrawn_late: "warning",
};
