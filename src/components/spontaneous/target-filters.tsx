"use client";

import { Search, X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import { Select } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export interface FilterOptions {
  tiers: { id: string; label: string }[];
  countries: string[];
  targets: string[];
  priorities: string[];
}

const KEYS = ["tier", "country", "target", "priority", "mail", "q"] as const;

/** Filters live in the URL: a filtered view can be bookmarked and shared with yourself. */
export function TargetFilters({ options, shown, total }: { options: FilterOptions; shown: number; total: number }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, start] = useTransition();

  function set(key: (typeof KEYS)[number], value: string) {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    start(() => router.replace(`${pathname}?${next.toString()}`, { scroll: false }));
  }
  const active = KEYS.some((k) => params.get(k));

  const select = (key: (typeof KEYS)[number], label: string, items: { value: string; label: string }[]) => (
    <Select
      aria-label={label}
      value={params.get(key) ?? ""}
      onChange={(e) => set(key, e.target.value)}
      className={cn("h-8 w-auto min-w-32 text-sm", params.get(key) && "border-foreground/40 font-medium")}
    >
      <option value="">{label}</option>
      {items.map((i) => (
        <option key={i.value} value={i.value}>
          {i.label}
        </option>
      ))}
    </Select>
  );

  return (
    <div className={cn("mb-4 flex flex-wrap items-center gap-2", pending && "opacity-70")}>
      <form
        className="relative"
        onSubmit={(e) => {
          e.preventDefault();
          set("q", String(new FormData(e.currentTarget).get("q") ?? "").trim());
        }}
      >
        <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
        <input
          key={params.get("q") ?? ""}
          name="q"
          defaultValue={params.get("q") ?? ""}
          placeholder="Entreprise, nom, mail…"
          aria-label="Rechercher dans la liste"
          className="h-8 w-56 rounded-md border border-border bg-surface pr-2 pl-8 text-sm placeholder:text-muted-foreground/70 focus-visible:ring-2 focus-visible:ring-ring/30 focus-visible:outline-none"
        />
      </form>
      {select(
        "tier",
        "Catégorie",
        options.tiers.map((t) => ({ value: t.id, label: t.label })),
      )}
      {select(
        "country",
        "Pays",
        options.countries.map((c) => ({ value: c, label: c })),
      )}
      {select(
        "target",
        "Cible",
        options.targets.map((c) => ({ value: c, label: c })),
      )}
      {select(
        "priority",
        "Priorité",
        options.priorities.map((p) => ({ value: p, label: `Priorité ${p}` })),
      )}
      {select("mail", "Mail", [
        { value: "with", label: "Avec mail" },
        { value: "without", label: "Mail à trouver" },
      ])}
      {active && (
        <button
          type="button"
          onClick={() => start(() => router.replace(pathname, { scroll: false }))}
          className="inline-flex h-8 items-center gap-1 rounded-md px-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <X className="size-3.5" /> Effacer
        </button>
      )}
      <span className="ml-auto font-mono text-[11px] tracking-wider text-muted-foreground uppercase tabular-nums">
        {shown === total ? `${total} entreprises` : `${shown} sur ${total}`}
      </span>
    </div>
  );
}
