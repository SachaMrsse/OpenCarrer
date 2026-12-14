"use client";

import { useActionState } from "react";
import { createApplicationAction, searchJobsAction } from "@/app/(app)/applications/actions";
import { ActionForm } from "@/components/ui/action-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export function JobSearch({ defaultQuery }: { defaultQuery: string }) {
  const [state, action, pending] = useActionState(searchJobsAction, null);
  return (
    <div>
      <form action={action} className="flex flex-wrap gap-2">
        <Input
          name="query"
          aria-label="Recherche d'offres"
          defaultValue={state?.query ?? defaultQuery}
          className="min-w-72 flex-1"
          placeholder="ex. stage go-to-market startup IA Paris 2027"
        />
        <Button type="submit" variant="primary" disabled={pending}>
          {pending ? "Recherche…" : "Chercher des offres"}
        </Button>
      </form>
      {state && !pending && (
        <p role="status" className={cn("mt-3 text-xs", state.ok ? "text-muted-foreground" : "text-danger")}>
          {state.message}
        </p>
      )}
      {state?.hits.length ? (
        <ul className="mt-3 divide-y divide-border border-y border-border">
          {state.hits.map((h) => (
            <li key={h.url} className="flex items-start gap-4 py-3">
              <div className="min-w-0 flex-1">
                <a
                  href={h.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-medium hover:underline"
                >
                  {h.title}
                </a>
                <p className="text-xs text-muted-foreground">
                  {h.source}
                  {h.publishedDate && ` · ${new Date(h.publishedDate).toLocaleDateString("fr-FR")}`}
                </p>
                {h.snippet && <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{h.snippet}</p>}
              </div>
              {h.alreadySaved ? (
                <span className="shrink-0 text-xs text-muted-foreground">Déjà ajoutée</span>
              ) : (
                <ActionForm
                  action={createApplicationAction}
                  submit="Ajouter"
                  className="shrink-0 space-y-1"
                  hidden={{
                    title: h.title.slice(0, 200),
                    sourceUrl: h.url,
                    source: h.source,
                    status: "saved",
                    kind: "job",
                  }}
                />
              )}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
