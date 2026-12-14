// Pure functions that turn applications into dashboard stats and Sankey flows.
// No database access here, so they are easy to unit test.

export type Status =
  | "discovered"
  | "saved"
  | "to_apply"
  | "preparing"
  | "applied"
  | "screening"
  | "interview"
  | "technical_interview"
  | "final_interview"
  | "team_matching"
  | "offer"
  | "accepted"
  | "declined"
  | "rejected"
  | "withdrawn"
  | "no_response";

export interface FunnelApplication {
  id: string;
  kind: "job" | "spontaneous";
  status: Status;
  /** Every status the application has been in (from its event history), current included. */
  reached: Status[];
}

export const PRE_APPLY: Status[] = ["discovered", "saved", "to_apply", "preparing"];
const INTERVIEW_STAGES: Status[] = [
  "screening",
  "interview",
  "technical_interview",
  "final_interview",
  "team_matching",
  "offer",
  "accepted",
  "declined",
];

export const NODE_LABELS: Record<string, string> = {
  applications: "Candidatures",
  pending: "En attente",
  no_response: "Sans réponse",
  rejected_early: "Refus sans entretien",
  withdrawn_early: "Retirée",
  interviews: "Entretiens",
  technical: "Entretien technique",
  final: "Entretien final",
  team_matching: "Team matching",
  in_progress: "En cours",
  rejected_late: "Refus après entretien",
  withdrawn_late: "Retirée",
  offers: "Offres reçues",
  accepted: "Acceptée",
  declined: "Déclinée",
  offer_withdrawn: "Offre retirée",
  offer_pending: "En réflexion",
};

// Statuses that prove the application was actually sent.
const SENT_EVIDENCE: Status[] = ["applied", ...INTERVIEW_STAGES];

/**
 * Sent = it reached "applied" or a later stage. A terminal status alone
 * (withdrawn, rejected, no_response) does not prove it: saved → withdrawn was never sent.
 */
export function isSent(app: FunnelApplication) {
  return SENT_EVIDENCE.some((s) => app.reached.includes(s) || app.status === s);
}

function has(app: FunnelApplication, ...s: Status[]) {
  return s.some((x) => app.reached.includes(x) || app.status === x);
}

/** Ordered list of node keys an application went through. Empty if never sent. */
export function applicationPath(app: FunnelApplication): string[] {
  if (!isSent(app)) return [];
  const path = ["applications"];

  if (!has(app, ...INTERVIEW_STAGES)) {
    if (app.status === "rejected") path.push("rejected_early");
    else if (app.status === "withdrawn") path.push("withdrawn_early");
    else if (app.status === "no_response") path.push("no_response");
    else path.push("pending");
    return path;
  }

  path.push("interviews");
  if (has(app, "technical_interview")) path.push("technical");
  if (has(app, "final_interview")) path.push("final");
  if (has(app, "team_matching")) path.push("team_matching");

  if (has(app, "offer", "accepted", "declined")) {
    path.push("offers");
    if (app.status === "accepted") path.push("accepted");
    else if (app.status === "declined") path.push("declined");
    else if (app.status === "withdrawn" || app.status === "rejected") path.push("offer_withdrawn");
    else path.push("offer_pending");
    return path;
  }

  if (app.status === "rejected") path.push("rejected_late");
  else if (app.status === "withdrawn") path.push("withdrawn_late");
  else path.push("in_progress");
  return path;
}

export interface FlowGraph {
  nodes: { id: string; label: string; value: number }[];
  links: { source: string; target: string; value: number; applicationIds: string[] }[];
  /** Application ids per node, to list them when a node is clicked. */
  members: Record<string, string[]>;
}

export function buildFlow(apps: FunnelApplication[]): FlowGraph {
  const linkMap = new Map<string, { source: string; target: string; ids: string[] }>();
  const members: Record<string, string[]> = {};

  for (const app of apps) {
    const path = applicationPath(app);
    path.forEach((node, i) => {
      (members[node] ??= []).push(app.id);
      if (i === 0) return;
      const key = `${path[i - 1]}->${node}`;
      const link = linkMap.get(key) ?? { source: path[i - 1], target: node, ids: [] };
      link.ids.push(app.id);
      linkMap.set(key, link);
    });
  }

  const nodes = Object.keys(members).map((id) => ({
    id,
    label: NODE_LABELS[id] ?? id,
    value: members[id].length,
  }));
  const links = [...linkMap.values()].map((l) => ({
    source: l.source,
    target: l.target,
    value: l.ids.length,
    applicationIds: l.ids,
  }));
  return { nodes, links, members };
}

export interface DashboardStats {
  total: number;
  sent: number;
  pending: number;
  interviews: number;
  offers: number;
  rejected: number;
  spontaneous: number;
  opportunities: number;
  /** Share of sent applications that got any answer (interview or rejection). Null if nothing sent. */
  responseRate: number | null;
  interviewRate: number | null;
}

export function computeStats(apps: FunnelApplication[]): DashboardStats {
  const sent = apps.filter(isSent);
  const interviews = sent.filter((a) => has(a, ...INTERVIEW_STAGES)).length;
  const responded = sent.filter((a) => has(a, ...INTERVIEW_STAGES) || a.status === "rejected").length;
  return {
    total: apps.length,
    sent: sent.length,
    pending: sent.filter((a) => a.status === "applied").length,
    interviews,
    offers: sent.filter((a) => has(a, "offer", "accepted", "declined")).length,
    rejected: sent.filter((a) => a.status === "rejected").length,
    spontaneous: sent.filter((a) => a.kind === "spontaneous").length,
    opportunities: apps.filter((a) => PRE_APPLY.includes(a.status)).length,
    responseRate: sent.length ? responded / sent.length : null,
    interviewRate: sent.length ? interviews / sent.length : null,
  };
}
