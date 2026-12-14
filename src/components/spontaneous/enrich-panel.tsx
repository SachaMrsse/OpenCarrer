"use client";

import { useActionState } from "react";
import { enrichAction, type EnrichState } from "@/app/(app)/spontaneous/actions";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function EnrichPanel({ pending: todo }: { pending: number }) {
  const [state, action, busy] = useActionState<EnrichState, FormData>(enrichAction, null);
  return (
    <form action={action} className="space-y-3">
      <p className="text-xs leading-relaxed text-muted-foreground">
        Pour chaque entreprise suivie : Exa trouve son site, puis Hunter cherche les RH, recruteurs et dirigeants avec
        leur email public. Par lots, pour garder le coût visible (environ 1 recherche Exa et 1 à 2 crédits Hunter par
        entreprise).
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <select
          name="n"
          defaultValue="10"
          aria-label="Taille du lot"
          className="h-8 rounded-md border border-border bg-surface px-2 text-xs"
        >
          {[5, 10, 25].map((n) => (
            <option key={n} value={n}>
              {n} entreprises
            </option>
          ))}
        </select>
        <Button type="submit" size="sm" variant="primary" disabled={busy || todo === 0}>
          {busy ? "Recherche en cours…" : "Compléter"}
        </Button>
        <span className="text-xs text-muted-foreground tabular-nums">{todo} à compléter</span>
      </div>
      {state && (
        <div className="space-y-1.5">
          <p className={cn("text-xs", state.ok ? "text-success" : "text-danger")}>{state.message}</p>
          {state.notes.length > 0 && (
            <details className="text-xs text-muted-foreground">
              <summary className="cursor-pointer">{state.notes.length} remarques</summary>
              <ul className="mt-1 list-disc space-y-0.5 pl-4">
                {state.notes.map((n) => (
                  <li key={n}>{n}</li>
                ))}
              </ul>
            </details>
          )}
        </div>
      )}
    </form>
  );
}
