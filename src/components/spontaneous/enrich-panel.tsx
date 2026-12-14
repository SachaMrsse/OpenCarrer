"use client";

import { useActionState, useState } from "react";
import { enrichAction, type EnrichState } from "@/app/(app)/spontaneous/actions";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export interface EnrichQueue {
  tier: string;
  label: string;
  count: number;
  /** Big groups: not searched unless chosen explicitly. */
  skippedByDefault?: boolean;
}

/** Finds decision-makers in small batches, and says up front what it may cost. */
export function EnrichPanel({ queues, hunter }: { queues: EnrichQueue[]; hunter: boolean }) {
  const [state, action, busy] = useActionState<EnrichState, FormData>(enrichAction, null);
  const [tier, setTier] = useState("");
  const [n, setN] = useState(10);
  const pool = tier
    ? (queues.find((q) => q.tier === tier)?.count ?? 0)
    : queues.filter((q) => !q.skippedByDefault).reduce((s, q) => s + q.count, 0);
  const batch = Math.min(n, pool);

  return (
    <form action={action} className="space-y-3">
      <ol className="space-y-1 text-xs leading-relaxed text-muted-foreground">
        <li>
          <span className="font-mono text-foreground">1</span> Hunter cherche le site et les personnes (Talent
          Acquisition, RH, DRH d&apos;abord).
        </li>
        <li>
          <span className="font-mono text-foreground">2</span> Sans RH trouvé, Exa cherche leur LinkedIn, puis Hunter
          leur mail.
        </li>
        <li>
          <span className="font-mono text-foreground">3</span> Priorité A d&apos;abord ; jamais deux fois la même
          entreprise ; grands groupes exclus par défaut.
        </li>
      </ol>
      <div className="flex flex-wrap items-center gap-2">
        <Select
          name="tier"
          value={tier}
          onChange={(e) => setTier(e.target.value)}
          aria-label="Catégorie"
          className="h-8 w-auto text-xs"
        >
          <option value="">Toutes sauf très connues</option>
          {queues.map((q) => (
            <option key={q.tier} value={q.tier}>
              {q.label} ({q.count})
            </option>
          ))}
        </Select>
        <Select
          name="n"
          value={String(n)}
          onChange={(e) => setN(Number(e.target.value))}
          aria-label="Taille du lot"
          className="h-8 w-auto text-xs"
        >
          {[5, 10, 25].map((x) => (
            <option key={x} value={x}>
              {x} entreprises
            </option>
          ))}
        </Select>
        <Button type="submit" size="sm" variant="ink" disabled={busy || batch === 0}>
          {busy ? "Recherche en cours…" : "Trouver les décideurs"}
        </Button>
      </div>
      <p className="font-mono text-[11px] tracking-wide text-muted-foreground uppercase tabular-nums">
        {pool} à compléter ·{" "}
        {hunter
          ? `≈ ${batch}-${batch * 3} crédits Hunter, ${batch} Exa au plus`
          : `${batch} recherches Exa (sites seulement)`}
      </p>
      {state && (
        <div className="space-y-1.5">
          <p role="status" className={cn("text-xs", state.ok ? "text-success" : "text-danger")}>
            {state.message}
          </p>
          {state.notes.length > 0 && (
            <details className="text-xs text-muted-foreground">
              <summary className="cursor-pointer">{state.notes.length} remarques</summary>
              <ul className="mt-1 list-disc space-y-0.5 pl-4">
                {state.notes.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </details>
          )}
        </div>
      )}
    </form>
  );
}
