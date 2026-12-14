"use client";

import { FileText, ListChecks, Mail, MessageSquare, PenLine, RotateCcw, UserPlus } from "lucide-react";
import { useActionState, useState } from "react";
import { askAssistantAction, type AssistantState } from "@/app/(app)/assistant/actions";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Label, Textarea } from "@/components/ui/input";
import { TASKS, type Task } from "@/lib/assistant/prompt";
import { cn } from "@/lib/utils";
import { CopyButton } from "./copy-button";

const ICONS: Record<Task, typeof FileText> = {
  cv: FileText,
  letter: PenLine,
  answer: ListChecks,
  email: Mail,
  linkedin: UserPlus,
  ask: MessageSquare,
};

const GROUPS = [
  { id: "offer", label: "Pour une offre publiée" },
  { id: "direct", label: "Pour une candidature spontanée" },
  { id: "other", label: "Autre" },
] as const;

const EXAMPLES: Partial<Record<Task, string[]>> = {
  ask: [
    "Est-ce que cette offre me correspond ? Qu'est-ce qui me manque ?",
    "Prépare-moi 8 questions d'entretien probables avec mes réponses.",
    "Résume ce que fait cette entreprise et pourquoi elle recrute.",
  ],
};

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="flex items-center gap-2 text-sm font-medium">
        <span className="flex size-5 items-center justify-center rounded-full bg-foreground text-[11px] text-background tabular-nums">
          {n}
        </span>
        {title}
      </h2>
      {children}
    </section>
  );
}

export function AssistantForm({ companies, aiReady }: { companies: string[]; aiReady: boolean }) {
  const [task, setTask] = useState<Task>("cv");
  const [language, setLanguage] = useState<"fr" | "en">("fr");
  const [question, setQuestion] = useState("");
  const [state, action, pending] = useActionState<AssistantState, FormData>(askAssistantAction, null);
  const t = TASKS[task];
  const direct = task === "email" || task === "linkedin";

  return (
    <div className="grid gap-10 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <form action={action} className="space-y-8">
        <input type="hidden" name="task" value={task} />
        <input type="hidden" name="language" value={language} />

        <Step n={1} title="Que veux-tu préparer ?">
          <div className="space-y-4">
            {GROUPS.map((g) => (
              <div key={g.id}>
                <p className="mb-1.5 text-xs text-muted-foreground">{g.label}</p>
                <div className="grid gap-2 sm:grid-cols-3">
                  {(Object.keys(TASKS) as Task[])
                    .filter((k) => TASKS[k].group === g.id)
                    .map((k) => {
                      const Icon = ICONS[k];
                      const active = task === k;
                      return (
                        <button
                          key={k}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setTask(k)}
                          className={cn(
                            "rounded-md border px-3 py-2.5 text-left transition-colors",
                            active ? "border-foreground/70 bg-muted/60" : "border-border hover:border-foreground/30",
                          )}
                        >
                          <span className="flex items-center gap-2 text-sm font-medium">
                            <Icon className="size-4 text-muted-foreground" strokeWidth={1.75} />
                            {TASKS[k].label}
                          </span>
                        </button>
                      );
                    })}
                </div>
              </div>
            ))}
          </div>
          <p className="rounded-md bg-muted/50 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
            <span className="font-medium text-foreground">Tu donnes :</span> {t.gives}.{" "}
            <span className="font-medium text-foreground">Tu reçois :</span> {t.gets}
          </p>
        </Step>

        <Step n={2} title="Le contexte">
          <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
            <div className="space-y-1.5">
              <Label htmlFor="company">Entreprise {direct ? "" : "(facultatif)"}</Label>
              <Input id="company" name="company" list="assistant-companies" placeholder="Ex. Qonto" required={direct} />
              <datalist id="assistant-companies">
                {companies.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>
            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-muted-foreground">Langue</span>
              <div role="radiogroup" aria-label="Langue" className="flex h-9 rounded-md border border-border p-0.5">
                {(["fr", "en"] as const).map((l) => (
                  <button
                    key={l}
                    type="button"
                    role="radio"
                    aria-checked={language === l}
                    onClick={() => setLanguage(l)}
                    className={cn(
                      "rounded px-3 text-xs transition-colors",
                      language === l ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {l === "fr" ? "Français" : "English"}
                  </button>
                ))}
              </div>
            </div>
          </div>
          {companies.length > 0 && (
            <p className="-mt-1 text-xs text-muted-foreground">
              Si l&apos;entreprise est dans tes contacts, Ross réutilise ce qu&apos;il sait déjà d&apos;elle.
            </p>
          )}

          {direct && (
            <div className="space-y-1.5">
              <Label htmlFor="recipient">Destinataire (facultatif)</Label>
              <Input id="recipient" name="recipient" placeholder="Ex. Bradley Lafond, CEO" />
            </div>
          )}

          {(task === "answer" || task === "ask" || direct) && (
            <div className="space-y-1.5">
              <Label htmlFor="question">
                {task === "answer"
                  ? "Question du formulaire"
                  : task === "ask"
                    ? "Ta demande"
                    : "Un détail à utiliser (facultatif)"}
              </Label>
              <Textarea
                id="question"
                name="question"
                rows={3}
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder={
                  direct ? "Ex. Ils viennent de lever 5 M€. On a un contact en commun : Basel Hammoda." : undefined
                }
              />
              {EXAMPLES[task] && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {EXAMPLES[task]!.map((e) => (
                    <button
                      key={e}
                      type="button"
                      onClick={() => setQuestion(e)}
                      className="rounded-full border border-border px-2.5 py-1 text-xs text-muted-foreground hover:border-foreground/30 hover:text-foreground"
                    >
                      {e}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {t.needsOffer || task === "ask" ? (
            <div className="space-y-1.5">
              <Label htmlFor="offer">Texte de l&apos;offre {t.needsOffer ? "" : "(facultatif)"}</Label>
              <Textarea
                id="offer"
                name="offer"
                rows={10}
                required={t.needsOffer}
                placeholder="Colle ici tout le texte de l'offre : missions, profil recherché, lieu, dates."
              />
            </div>
          ) : null}
        </Step>

        <div className="flex items-center gap-3">
          <Button type="submit" variant="primary" disabled={pending || !aiReady}>
            {pending ? "Ross rédige…" : `Préparer ${t.label.toLowerCase()}`}
          </Button>
          {!aiReady && <span className="text-xs text-warning">Connecte une IA dans Paramètres &gt; Connexions.</span>}
        </div>
      </form>

      <div className="xl:sticky xl:top-8 xl:self-start">
        <Step n={3} title="Le résultat">
          <Card aria-live="polite" className="min-h-72">
            {state?.ok ? (
              <>
                <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-2">
                  <span className="truncate text-xs text-muted-foreground">{state.model}</span>
                  <div className="flex gap-1">
                    <CopyButton text={state.text} />
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
                    >
                      <RotateCcw className="size-3.5" /> Modifier
                    </Button>
                  </div>
                </div>
                <pre className="max-h-[70vh] overflow-auto whitespace-pre-wrap px-4 py-4 font-sans text-sm leading-relaxed">
                  {state.text}
                </pre>
              </>
            ) : (
              <div className="flex min-h-72 flex-col items-center justify-center gap-2 p-8 text-center text-sm text-muted-foreground">
                {state && !state.ok ? (
                  <span className="text-danger">{state.message}</span>
                ) : pending ? (
                  <>
                    <span className="size-4 animate-spin rounded-full border-2 border-border border-t-foreground" />
                    Rédaction en cours, 15 à 40 secondes.
                  </>
                ) : (
                  <>
                    <span>Le texte apparaîtra ici.</span>
                    <span className="text-xs">
                      Ross n&apos;utilise que ton profil : rien n&apos;est inventé, rien n&apos;est envoyé. Relis avant
                      de copier.
                    </span>
                  </>
                )}
              </div>
            )}
          </Card>
        </Step>
      </div>
    </div>
  );
}
