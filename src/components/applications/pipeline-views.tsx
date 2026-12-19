import Link from "next/link";
import { setStatusAction } from "@/app/(app)/applications/actions";
import type { Status } from "@/lib/stats/funnel";
import { LANE_PRIORITY, laneOf } from "@/lib/stats/pipeline";
import { cn } from "@/lib/utils";
import { DeleteApplicationButton } from "./delete-button";
import { LANE_TONE } from "./lane-tone";
import { StatusSelect } from "./status-select";
import { ApplicationSheet, CardMeta, type SheetItem } from "./application-sheet";
import { JobTitle } from "./job-title";
import { TABLE, TABLE_SHELL, TBODY, TD, TH, THEAD, TR_HOVER } from "@/components/ui/table";

export { PipelineBoard } from "./pipeline-board";

export interface AppItem extends SheetItem {
  source: string | null;
  appliedAt: Date | null;
  isDemo: boolean;
  contact: string | null;
}

const fmt = (d: Date | null) => (d ? d.toLocaleDateString("fr-FR", { day: "numeric", month: "short" }) : "—");

/** Live conversations first, then offers, waiting (oldest first: closest to "no response"), to send, closed. */
function sortApps<T extends { status: Status; appliedAt: Date | null }>(apps: T[]): T[] {
  return [...apps].sort((a, b) => {
    const la = LANE_PRIORITY[laneOf(a.status)];
    const lb = LANE_PRIORITY[laneOf(b.status)];
    if (la !== lb) return la - lb;
    return (b.appliedAt?.getTime() ?? 0) - (a.appliedAt?.getTime() ?? 0);
  });
}

/** The plain list, one row per application. */
export function ApplicationTable({ apps, showContact }: { apps: AppItem[]; showContact?: boolean }) {
  const headers = ["Entreprise", "Poste", showContact ? "Contact" : "Source", "Envoyée", "Statut", ""];
  return (
    <div className={TABLE_SHELL}>
      <table className={TABLE}>
        <thead className={THEAD}>
          <tr>
            {headers.map((h, i) => (
              <th key={i} className={TH}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className={TBODY}>
          {sortApps(apps).map((a) => (
            <tr key={a.id} className={TR_HOVER}>
              <td className={cn(TD, "font-medium")}>
                <span className="flex items-center gap-2.5">
                  <span className={cn("size-1.5 shrink-0 rounded-full", LANE_TONE[laneOf(a.status)].dot)} />
                  {a.companyId ? (
                    <Link href={`/companies/${a.companyId}`} className="hover:underline">
                      {a.company}
                    </Link>
                  ) : (
                    (a.company ?? "—")
                  )}
                  {a.isDemo && <span className="text-xs font-normal text-warning">démo</span>}
                </span>
              </td>
              <td className={TD}>
                <ApplicationSheet
                  item={a}
                  trigger={
                    <span className="block space-y-0.5">
                      <span className="hover:underline">
                        <JobTitle title={a.title} />
                      </span>
                      <CardMeta item={a} />
                    </span>
                  }
                />
              </td>
              <td className={cn(TD, "text-muted-foreground")}>{(showContact ? a.contact : a.source) ?? "—"}</td>
              <td className={cn(TD, "text-xs text-muted-foreground tabular-nums")}>{fmt(a.appliedAt)}</td>
              <td className={TD}>
                <StatusSelect id={a.id} status={a.status} action={setStatusAction} />
              </td>
              <td className={cn(TD, "text-right")}>
                <DeleteApplicationButton id={a.id} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
