// Shared by server and client components (a "use client" file cannot export plain values to the server).
import type { LaneId } from "@/lib/stats/pipeline";

/** One color per stage family, the same everywhere (table, board, legend). */
export const LANE_TONE: Record<LaneId, { dot: string; field: string }> = {
  todo: { dot: "bg-neutral/60", field: "border-border" },
  waiting: { dot: "bg-warning", field: "border-warning/40 bg-warning/5" },
  talks: { dot: "bg-primary", field: "border-primary/40 bg-primary/5 font-medium" },
  offers: { dot: "bg-success", field: "border-success/50 bg-success/10 font-medium" },
  closed: { dot: "bg-muted-foreground/40", field: "border-border text-muted-foreground" },
};
