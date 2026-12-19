import { PERIODS, type KindFilter, type PeriodKey } from "@/lib/data/dashboard";
import { Segmented } from "@/components/ui/segmented";

const KINDS: { key: KindFilter; label: string }[] = [
  { key: "all", label: "Toutes" },
  { key: "job", label: "Offres" },
  { key: "spontaneous", label: "Spontanées" },
];

export function DashboardFilters({ period, kind }: { period: PeriodKey; kind: KindFilter }) {
  return (
    <div className="flex items-center gap-2">
      <Segmented options={KINDS} active={kind} href={(k) => `/?period=${period}&kind=${k}`} />
      <Segmented options={PERIODS} active={period} href={(p) => `/?period=${p}&kind=${kind}`} />
    </div>
  );
}
