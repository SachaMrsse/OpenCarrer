import { Card } from "@/components/ui/card";
import type { DashboardStats } from "@/lib/stats/funnel";
import { cn, formatPercent } from "@/lib/utils";

type Tone = "primary" | "success" | "danger" | "neutral";
const BAR: Record<Tone, string> = {
  primary: "bg-primary",
  success: "bg-success",
  danger: "bg-danger",
  neutral: "bg-neutral",
};

/** One key figure: the count, and its share of a base (e.g. interviews out of sent). */
function StatCard({
  label,
  value,
  share,
  of,
  tone,
}: {
  label: string;
  value: number;
  share: number | null;
  of: string;
  tone: Tone;
}) {
  return (
    <Card className="p-4">
      <p className="text-xs text-muted-foreground">{label}</p>
      <div className="mt-2 flex items-baseline justify-between gap-2">
        <span className="text-2xl font-semibold tabular-nums tracking-tight">{value}</span>
        <span className="text-xs tabular-nums text-muted-foreground">{formatPercent(share)}</span>
      </div>
      <div className="mt-3 h-1 overflow-hidden rounded-full bg-muted" aria-hidden>
        <div className={cn("h-full rounded-full", BAR[tone])} style={{ width: `${Math.round((share ?? 0) * 100)}%` }} />
      </div>
      <p className="mt-2 text-[11px] text-muted-foreground">{of}</p>
    </Card>
  );
}

export function StatRow({ stats }: { stats: DashboardStats }) {
  const ofSent = (n: number) => (stats.sent ? n / stats.sent : null);
  const secondary = [
    { label: "En attente", value: stats.pending },
    { label: "Spontanées", value: stats.spontaneous },
    { label: "Opportunités repérées", value: stats.opportunities },
    { label: "Taux de réponse", value: formatPercent(stats.responseRate) },
  ];
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Envoyées"
          value={stats.sent}
          share={stats.total ? stats.sent / stats.total : null}
          of={`sur ${stats.total} candidature${stats.total > 1 ? "s" : ""}`}
          tone="primary"
        />
        <StatCard
          label="Entretiens"
          value={stats.interviews}
          share={ofSent(stats.interviews)}
          of="des envoyées"
          tone="primary"
        />
        <StatCard label="Offres" value={stats.offers} share={ofSent(stats.offers)} of="des envoyées" tone="success" />
        <StatCard label="Refus" value={stats.rejected} share={ofSent(stats.rejected)} of="des envoyées" tone="danger" />
      </div>
      <dl className="flex flex-wrap gap-x-8 gap-y-2 px-1 text-sm">
        {secondary.map((s) => (
          <div key={s.label} className="flex items-baseline gap-2">
            <dt className="text-muted-foreground">{s.label}</dt>
            <dd className="font-medium tabular-nums">{s.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
