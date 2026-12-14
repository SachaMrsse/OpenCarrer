"use client";

import { useActionState } from "react";
import { addCompanyAction } from "@/app/(app)/companies/actions";
import { discoverAction } from "@/app/(app)/spontaneous/actions";
import { ActionForm } from "@/components/ui/action-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export function DiscoverPanel({ suggestions }: { suggestions: string[] }) {
  const [state, action, pending] = useActionState(discoverAction, null);
  return (
    <div>
      <form action={action} className="flex flex-wrap gap-2">
        <Input
          name="query"
          aria-label="Recherche d'entreprises"
          defaultValue={suggestions[0] ?? ""}
          placeholder="ex. startups climat qui recrutent en business development à Paris"
          className="min-w-72 flex-1"
          list="discover-suggestions"
        />
        <datalist id="discover-suggestions">
          {suggestions.map((s) => (
            <option key={s} value={s} />
          ))}
        </datalist>
        <select
          name="n"
          defaultValue="10"
          aria-label="Nombre de résultats"
          className="ui-select appearance-none pr-7 h-9 rounded-md border border-border bg-surface pl-2.5 text-sm"
        >
          <option value="10">10</option>
          <option value="25">25</option>
        </select>
        <Button type="submit" variant="ink" size="md" disabled={pending}>
          {pending ? "Recherche…" : "Découvrir"}
        </Button>
      </form>
      <p className="mt-2 text-xs text-muted-foreground">
        Exa cherche des entreprises, en excluant celles déjà dans ta liste. Une recherche consomme un peu de crédit Exa.
      </p>
      {state && !pending && (
        <p role="status" className={cn("mt-4 text-xs", state.ok ? "text-muted-foreground" : "text-danger")}>
          {state.message}
        </p>
      )}
      {state?.hits.length ? (
        <ul className="mt-3 divide-y divide-border border-y border-border">
          {state.hits.map((h) => (
            <li key={h.domain} className="flex items-start gap-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">
                  {h.name}{" "}
                  <a
                    href={h.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ml-1 text-xs font-normal text-muted-foreground hover:underline"
                  >
                    {h.domain}
                  </a>
                </p>
                {h.snippet && <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{h.snippet}</p>}
              </div>
              <ActionForm
                action={addCompanyAction}
                submit="Suivre"
                pendingLabel="Ajout…"
                className="shrink-0 space-y-1"
                hidden={{ name: h.name, website: h.domain, description: h.snippet, source: "exa" }}
              />
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
