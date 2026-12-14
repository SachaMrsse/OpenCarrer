import { ExternalLink } from "lucide-react";
import Link from "next/link";
import { setStatusAction } from "@/app/(app)/applications/actions";
import type { Status } from "@/lib/stats/funnel";
import { LANE_PRIORITY, LANES, laneOf, pipelineCounts, type LaneId } from "@/lib/stats/pipeline";
import { NO_RESPONSE_DAYS } from "@/lib/outreach/targets";
import { cn } from "@/lib/utils";
import { DeleteApplicationButton } from "./delete-button";
import { LANE_TONE } from "./lane-tone";
import { StatusSelect } from "./status-select";

export interface AppItem {
  id: string;
  title: string;
  status: Status;
  source: string | null;
  sourceUrl: string | null;
  appliedAt: Date | null;
  isDemo: boolean;
  companyId: string | null;
  company: string | null;
  contact: string | null;
}

const fmt = (d: Date | null) => (d ? d.toLocaleDateString("fr-FR", { day: "numeric", month: "short" }) : "—");
const pct = (x: number | null) => (x === null ? "—" : `${Math.round(x * 100)} %`);
const daysSince = (d: Date | null, now: number) => (d ? Math.floor((now - d.getTime()) / 864e5) : null);

/** Live conversations first, then offers, waiting (oldest first: closest to "no response"), to send, closed. */
export function sortApps<T extends { status: Status; appliedAt: Date | null }>(apps: T[]): T[] {
  return [...apps].sort((a, b) => {
    const la = LANE_PRIORITY[laneOf(a.status)];
    const lb = LANE_PRIORITY[laneOf(b.status)];
    if (la !== lb) return la - lb;
    return (b.appliedAt?.getTime() ?? 0) - (a.appliedAt?.getTime() ?? 0);
  });
}

/** One line of counters, each one a filter. */
export function PipelineSummary({
  apps,
  hrefFor,
  active,
}: {
  apps: { status: Status }[];
  /** Makes each counter a link that filters the list (Candidatures). */
  hrefFor?: (lane: LaneId | null) => string;
  active?: LaneId | null;
}) {
  const c = pipelineCounts(apps);
  const items: { lane: LaneId | null; label: string; value: number | string; hint?: string }[] = [
    { lane: "todo", label: "À envoyer", value: c.toSend },
    { lane: "waiting", label: "En attente", value: c.waiting, hint: `« Sans réponse » après ${NO_RESPONSE_DAYS} j` },
    { lane: "talks", label: "En discussion", value: c.talks },
    { lane: "closed", label: "Terminées", value: apps.filter((a) => laneOf(a.status) === "closed").length },
    {
      lane: null,
      label: "Taux de réponse",
      value: pct(c.responseRate),
      hint: `${c.answered} réponses / ${c.sent} envois`,
    },
  ];
  return (
    <dl className="mb-6 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border shadow-paper sm:grid-cols-5">
      {items.map((i) => {
        const body = (
          <>
            <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
              {i.lane && <span className={cn("size-1.5 rounded-full", LANE_TONE[i.lane].dot)} />}
              {i.label}
            </dt>
            <dd className="mt-1 text-2xl font-semibold tracking-tight tabular-nums">{i.value}</dd>
            {i.hint && <p className="mt-0.5 text-[11px] text-muted-foreground">{i.hint}</p>}
          </>
        );
        const cls = cn("block bg-surface px-4 py-3", active === i.lane && i.lane && "bg-muted");
        return i.lane && hrefFor ? (
          <Link
            key={i.label}
            href={hrefFor(active === i.lane ? null : i.lane)}
            scroll={false}
            className={cn(cls, "transition-colors hover:bg-muted/60")}
            aria-current={active === i.lane ? "true" : undefined}
          >
            {body}
          </Link>
        ) : (
          <div key={i.label} className={cls}>
            {body}
          </div>
        );
      })}
    </dl>
  );
}

/** Lanes by stage, with a count on each, like a Kanban. */
export function PipelineBoard({ apps, now }: { apps: AppItem[]; now: Date }) {
  return (
    <div className="grid gap-3 overflow-x-auto pb-2 md:grid-cols-5">
      {LANES.map((lane) => {
        const items = sortApps(apps.filter((a) => lane.statuses.includes(a.status)));
        const tone = LANE_TONE[lane.id as LaneId];
        return (
          <section key={lane.id} className="min-w-52 rounded-xl bg-muted/60 p-2" aria-label={lane.label}>
            <h3 className="flex items-center justify-between px-1.5 pt-1 pb-2 text-xs font-medium">
              <span className="flex items-center gap-1.5">
                <span className={cn("size-1.5 rounded-full", tone.dot)} />
                {lane.label}
              </span>
              <span className="font-mono text-muted-foreground tabular-nums">{items.length}</span>
            </h3>
            <div className="space-y-2">
              {items.map((a) => {
                const days = daysSince(a.appliedAt, now.getTime());
                return (
                  <div key={a.id} className="space-y-2 rounded-lg border border-border bg-surface p-3 shadow-paper">
                    <div>
                      <p className="truncate text-sm leading-snug font-medium">{a.company ?? a.title}</p>
                      {a.company && <p className="truncate text-xs text-muted-foreground">{a.title}</p>}
                    </div>
                    {a.status === "applied" && days !== null && (
                      <p className="font-mono text-[10.5px] text-muted-foreground">
                        envoyée il y a {days} j
                        {days >= NO_RESPONSE_DAYS - 7 &&
                          ` · sans réponse dans ${Math.max(0, NO_RESPONSE_DAYS - days)} j`}
                      </p>
                    )}
                    <StatusSelect id={a.id} status={a.status} action={setStatusAction} className="w-full" />
                  </div>
                );
              })}
              {items.length === 0 && <p className="px-1.5 pb-2 text-xs text-muted-foreground/70">Vide</p>}
            </div>
          </section>
        );
      })}
    </div>
  );
}

/** The plain list, one row per application. */
export function ApplicationTable({ apps, showContact }: { apps: AppItem[]; showContact?: boolean }) {
  const headers = ["Entreprise", "Poste", showContact ? "Contact" : "Source", "Envoyée", "Statut", ""];
  return (
    <div className="overflow-x-auto rounded-xl border border-border bg-surface shadow-paper">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-border text-xs text-muted-foreground">
          <tr>
            {headers.map((h, i) => (
              <th key={i} className="px-4 py-2.5 font-medium">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {sortApps(apps).map((a) => (
            <tr key={a.id} className="hover:bg-muted/40">
              <td className="px-4 py-2.5 font-medium">
                <span className="flex items-center gap-2">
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
              <td className={cn("px-4 py-2.5", a.title === "À compléter" && "text-muted-foreground italic")}>
                {a.sourceUrl ? (
                  <a
                    href={a.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 hover:underline"
                  >
                    {a.title} <ExternalLink className="size-3 text-muted-foreground" />
                  </a>
                ) : (
                  a.title
                )}
              </td>
              <td className="px-4 py-2.5 text-muted-foreground">{(showContact ? a.contact : a.source) ?? "—"}</td>
              <td className="px-4 py-2.5 font-mono text-xs text-muted-foreground tabular-nums">{fmt(a.appliedAt)}</td>
              <td className="px-4 py-2.5">
                <StatusSelect id={a.id} status={a.status} action={setStatusAction} />
              </td>
              <td className="px-4 py-2.5 text-right">
                <DeleteApplicationButton id={a.id} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
