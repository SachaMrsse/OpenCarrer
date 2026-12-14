// Pipeline lanes and counters shared by Candidatures and Spontanées. Pure: unit tested.
import type { Status } from "./funnel";

export const LANES: { id: string; label: string; statuses: Status[] }[] = [
  { id: "todo", label: "À envoyer", statuses: ["discovered", "saved", "to_apply", "preparing"] },
  { id: "waiting", label: "En attente de réponse", statuses: ["applied"] },
  {
    id: "talks",
    label: "En discussion",
    statuses: ["screening", "interview", "technical_interview", "final_interview", "team_matching"],
  },
  { id: "offers", label: "Offres", statuses: ["offer", "accepted", "declined"] },
  { id: "closed", label: "Terminées", statuses: ["rejected", "withdrawn", "no_response"] },
];

const NOT_SENT: Status[] = ["discovered", "saved", "to_apply", "preparing"];
const ANSWERED: Status[] = [
  "screening",
  "interview",
  "technical_interview",
  "final_interview",
  "team_matching",
  "offer",
  "accepted",
  "declined",
  "rejected",
];

export interface PipelineCounts {
  total: number;
  toSend: number;
  sent: number;
  waiting: number;
  answered: number;
  positive: number;
  /** Answers / sent (withdrawn ones excluded), or null when nothing was sent. */
  responseRate: number | null;
}

export function pipelineCounts(apps: { status: Status }[]): PipelineCounts {
  const c = { total: apps.length, toSend: 0, sent: 0, waiting: 0, answered: 0, positive: 0 };
  let withdrawn = 0;
  for (const { status } of apps) {
    if (NOT_SENT.includes(status)) c.toSend++;
    else c.sent++;
    if (status === "applied") c.waiting++;
    if (ANSWERED.includes(status)) c.answered++;
    if (ANSWERED.includes(status) && status !== "rejected") c.positive++;
    if (status === "withdrawn") withdrawn++;
  }
  const base = c.sent - withdrawn;
  return { ...c, responseRate: base > 0 ? c.answered / base : null };
}
