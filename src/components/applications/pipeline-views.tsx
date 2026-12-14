import { ExternalLink } from "lucide-react";
import Link from "next/link";
import { setStatusAction } from "@/app/(app)/applications/actions";
import type { Status } from "@/lib/stats/funnel";
import { LANES, pipelineCounts } from "@/lib/stats/pipeline";
import { cn } from "@/lib/utils";
import { DeleteApplicationButton } from "./delete-button";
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

/** One line of counters: how many are out, how many still wait for an answer. */
export function PipelineSummary({ apps }: { apps: { status: Status }[] }) {
  const c = pipelineCounts(apps);
  const items = [
    { label: "À envoyer", value: c.toSend },
    { label: "Envoyées", value: c.sent },
    { label: "En attente de réponse", value: c.waiting, tone: "text-warning" },
    { label: "Réponses", value: c.answered, tone: "text-primary" },
    { label: "Taux de réponse", value: pct(c.responseRate) },
  ];
  return (
    <dl className="mb-6 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-5">
      {items.map((i) => (
        <div key={i.label} className="bg-surface px-4 py-3">
          <dt className="text-xs text-muted-foreground">{i.label}</dt>
          <dd className={cn("mt-1 text-xl font-semibold tabular-nums tracking-tight", i.tone)}>{i.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Lanes by stage, with a count on each, like a Kanban. */
export function PipelineBoard({ apps }: { apps: AppItem[] }) {
  return (
    <div className="grid gap-3 overflow-x-auto pb-2 md:grid-cols-5">
      {LANES.map((lane) => {
        const items = apps.filter((a) => lane.statuses.includes(a.status));
        return (
          <section key={lane.id} className="min-w-52 rounded-lg bg-muted/50 p-2" aria-label={lane.label}>
            <h3 className="flex items-center justify-between px-1.5 pt-1 pb-2 text-xs font-medium text-muted-foreground">
              {lane.label}
              <span className="tabular-nums">{items.length}</span>
            </h3>
            <div className="space-y-2">
              {items.map((a) => (
                <div key={a.id} className="space-y-2 rounded-md border border-border bg-surface p-3">
                  <p className="text-sm leading-snug font-medium">{a.company ?? a.title}</p>
                  {a.company && <p className="text-xs text-muted-foreground">{a.title}</p>}
                  <StatusSelect id={a.id} status={a.status} action={setStatusAction} className="w-full" />
                </div>
              ))}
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
    <div className="overflow-x-auto rounded-lg border border-border">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-border bg-muted/40 text-xs text-muted-foreground">
          <tr>
            {headers.map((h, i) => (
              <th key={i} className="px-4 py-2.5 font-medium">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {apps.map((a) => (
            <tr key={a.id} className="hover:bg-muted/30">
              <td className="px-4 py-2.5 font-medium">
                {a.companyId ? (
                  <Link href={`/companies/${a.companyId}`} className="hover:underline">
                    {a.company}
                  </Link>
                ) : (
                  (a.company ?? "—")
                )}
                {a.isDemo && <span className="ml-2 text-xs font-normal text-warning">démo</span>}
              </td>
              <td className="px-4 py-2.5">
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
              <td className="px-4 py-2.5 text-muted-foreground tabular-nums">{fmt(a.appliedAt)}</td>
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
