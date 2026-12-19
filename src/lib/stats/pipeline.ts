// Pipeline lanes and counters shared by Candidatures and Spontanées. Pure: unit tested.
import type { Status } from "./funnel";

export const LANES: { id: string; label: string; statuses: Status[] }[] = [
  // Offers Robin found (or you saved), each with a fit score: pick the ones worth applying to.
  { id: "interesting", label: "Intéressant", statuses: ["discovered", "saved"] },
  { id: "todo", label: "À envoyer", statuses: ["to_apply", "preparing"] },
  { id: "waiting", label: "Envoyé", statuses: ["applied"] },
  // They answered, but later: "come back in December". A date goes with it, and the calendar.
  { id: "reply", label: "Réponse", statuses: ["screening"] },
  {
    id: "talks",
    label: "Appel",
    statuses: ["interview", "technical_interview", "final_interview", "team_matching"],
  },
  { id: "offers", label: "Offre", statuses: ["offer", "accepted", "declined"] },
  { id: "closed", label: "Non", statuses: ["rejected", "withdrawn", "no_response"] },
];

export type LaneId = "interesting" | "todo" | "waiting" | "reply" | "talks" | "offers" | "closed";

export function laneOf(status: Status): LaneId {
  return (LANES.find((l) => l.statuses.includes(status))?.id ?? "todo") as LaneId;
}

/** Display order of a list: live conversations first, then offers, waiting, to send, closed. */
export const LANE_PRIORITY: Record<LaneId, number> = {
  talks: 0,
  offers: 1,
  reply: 2,
  waiting: 3,
  todo: 4,
  interesting: 5,
  closed: 6,
};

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
  /** In talks now (screening to team matching). */
  talks: number;
  noResponse: number;
  /** Answers / sent (withdrawn ones excluded), or null when nothing was sent. */
  responseRate: number | null;
}

export function pipelineCounts(apps: { status: Status }[]): PipelineCounts {
  const c = { total: apps.length, toSend: 0, sent: 0, waiting: 0, answered: 0, positive: 0, talks: 0, noResponse: 0 };
  let withdrawn = 0;
  for (const { status } of apps) {
    if (NOT_SENT.includes(status)) c.toSend++;
    else c.sent++;
    if (status === "applied") c.waiting++;
    if (ANSWERED.includes(status)) c.answered++;
    if (ANSWERED.includes(status) && status !== "rejected") c.positive++;
    if (status === "withdrawn") withdrawn++;
    if (status === "no_response") c.noResponse++;
    if (laneOf(status) === "talks") c.talks++;
  }
  const base = c.sent - withdrawn;
  return { ...c, responseRate: base > 0 ? c.answered / base : null };
}
