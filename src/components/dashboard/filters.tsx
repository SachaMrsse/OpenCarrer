import Link from "next/link";
import { PERIODS, type KindFilter, type PeriodKey } from "@/lib/data/dashboard";
import { cn } from "@/lib/utils";

const KINDS: { key: KindFilter; label: string }[] = [
  { key: "all", label: "Toutes" },
  { key: "job", label: "Offres" },
  { key: "spontaneous", label: "Spontanées" },
];

function Segment<T extends string>({
  options,
  active,
  href,
}: {
  options: { key: T; label: string }[];
  active: T;
  href: (key: T) => string;
}) {
  return (
    <div className="flex rounded-md border border-border bg-surface p-0.5">
      {options.map((o) => (
        <Link
          key={o.key}
          href={href(o.key)}
          scroll={false}
          className={cn(
            "rounded px-2.5 py-1 text-xs transition-colors",
            o.key === active ? "bg-muted font-medium text-foreground" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {o.label}
        </Link>
      ))}
    </div>
  );
}

export function DashboardFilters({ period, kind }: { period: PeriodKey; kind: KindFilter }) {
  return (
    <div className="flex items-center gap-2">
      <Segment options={KINDS} active={kind} href={(k) => `/?period=${period}&kind=${k}`} />
      <Segment options={PERIODS} active={period} href={(p) => `/?period=${p}&kind=${kind}`} />
    </div>
  );
}
