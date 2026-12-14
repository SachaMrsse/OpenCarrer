"use client";

import { useActionState, useState } from "react";
import { askAssistantAction, type AssistantState } from "@/app/(app)/assistant/actions";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { TASKS, type Task } from "@/lib/assistant/prompt";
import { cn } from "@/lib/utils";
import { CopyButton } from "./copy-button";

export function AssistantForm({ companies, aiReady }: { companies: string[]; aiReady: boolean }) {
  const [task, setTask] = useState<Task>("cv");
  const [state, action, pending] = useActionState<AssistantState, FormData>(askAssistantAction, null);
  const t = TASKS[task];
  const showQuestion = task === "ask" || task === "answer";

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <form action={action} className="space-y-4">
        <input type="hidden" name="task" value={task} />
        <div role="tablist" aria-label="Type de demande" className="flex flex-wrap gap-1.5">
          {(Object.keys(TASKS) as Task[]).map((k) => (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={task === k}
              onClick={() => setTask(k)}
              className={cn(
                "rounded-full border px-3 py-1 text-xs transition-colors",
                task === k
                  ? "border-foreground bg-foreground text-background"
                  : "border-border text-muted-foreground hover:border-foreground/30 hover:text-foreground",
              )}
            >
              {TASKS[k].label}
            </button>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">{t.hint}</p>

        <div className="grid gap-3 sm:grid-cols-[1fr_140px]">
          <div className="space-y-1.5">
            <Label htmlFor="company">Entreprise</Label>
            <Input id="company" name="company" list="assistant-companies" placeholder="Ex. Qonto" />
            <datalist id="assistant-companies">
              {companies.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="language">Langue</Label>
            <Select id="language" name="language" className="w-full" defaultValue="fr">
              <option value="fr">Français</option>
              <option value="en">English</option>
            </Select>
          </div>
        </div>

        {showQuestion && (
          <div className="space-y-1.5">
            <Label htmlFor="question">{task === "answer" ? "Question du formulaire" : "Ta demande"}</Label>
            <Textarea id="question" name="question" rows={3} />
          </div>
        )}
        <div className="space-y-1.5">
          <Label htmlFor="offer">Offre {t.needsOffer ? "" : "(facultatif)"}</Label>
          <Textarea id="offer" name="offer" rows={12} placeholder="Colle ici le texte complet de l'offre." />
        </div>
        <div className="flex items-center gap-3">
          <Button type="submit" variant="primary" size="sm" disabled={pending || !aiReady}>
            {pending ? "Rédaction…" : "Générer"}
          </Button>
          {!aiReady && <span className="text-xs text-warning">Connecte une IA dans Paramètres.</span>}
        </div>
      </form>

      <Card aria-live="polite" className="min-h-64">
        {state?.ok ? (
          <>
            <div className="flex items-center justify-between border-b border-border px-4 py-2">
              <span className="text-xs text-muted-foreground">{state.model}</span>
              <CopyButton text={state.text} />
            </div>
            <pre className="whitespace-pre-wrap px-4 py-4 font-sans text-sm leading-relaxed">{state.text}</pre>
          </>
        ) : (
          <div className="flex h-full min-h-64 items-center justify-center p-8 text-center text-sm text-muted-foreground">
            {state && !state.ok ? (
              <span className="text-danger">{state.message}</span>
            ) : pending ? (
              "Rédaction en cours, 15 à 40 secondes."
            ) : (
              "Le résultat s'affiche ici. Relis toujours avant d'envoyer."
            )}
          </div>
        )}
      </Card>
    </div>
  );
}
