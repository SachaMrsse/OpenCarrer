import type { DashboardStats } from "@/lib/stats/funnel";
import { formatPercent } from "@/lib/utils";

export function StatRow({ stats }: { stats: DashboardStats }) {
  const items = [
    { label: "Envoyées", value: stats.sent },
    { label: "En attente", value: stats.pending },
    { label: "Entretiens", value: stats.interviews },
    { label: "Offres", value: stats.offers },
    { label: "Refus", value: stats.rejected },
    { label: "Spontanées", value: stats.spontaneous },
    { label: "Opportunités", value: stats.opportunities, hint: "Repérées, pas encore envoyées" },
    { label: "Taux de réponse", value: formatPercent(stats.responseRate) },
    { label: "Conversion entretien", value: formatPercent(stats.interviewRate) },
  ];
  return (
    <dl className="grid grid-cols-3 gap-x-6 gap-y-5 sm:grid-cols-5 lg:grid-cols-9">
      {items.map((i) => (
        <div key={i.label} title={i.hint}>
          <dt className="text-xs text-muted-foreground">{i.label}</dt>
          <dd className="mt-1 text-xl font-semibold tabular-nums tracking-tight">{i.value}</dd>
        </div>
      ))}
    </dl>
  );
}
