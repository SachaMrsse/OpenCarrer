import Link from "next/link";
import { AssistantForm } from "@/components/assistant/assistant-form";
import { CopyButton } from "@/components/assistant/copy-button";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { resolveAI } from "@/lib/ai/resolve";
import { TASKS, type Task } from "@/lib/assistant/prompt";
import { listAssistantRuns } from "@/lib/assistant/run";
import { requireUser } from "@/lib/auth/session";
import { listCompanies } from "@/lib/data/crm";
import { deleteRunAction } from "./actions";

const fmt = new Intl.DateTimeFormat("fr-FR", { dateStyle: "short", timeStyle: "short" });

export default async function AssistantPage() {
  const user = await requireUser();
  const [ai, companies, runs] = await Promise.all([
    resolveAI(user.id),
    listCompanies(user.id),
    listAssistantRuns(user.id),
  ]);

  return (
    <>
      <PageHeader
        title="Assistant"
        description="CV, lettres et messages ciblés à partir de ton profil. Rien n'est envoyé : tu relis, tu copies."
        actions={
          <Link href="/profile" className="text-xs text-muted-foreground underline-offset-4 hover:underline">
            Compléter mon profil
          </Link>
        }
      />
      <AssistantForm companies={companies.map((c) => c.name)} aiReady={Boolean(ai)} />

      {runs.length > 0 && (
        <section className="mt-12">
          <h2 className="mb-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">Historique</h2>
          <ul className="divide-y divide-border rounded-lg border border-border bg-surface">
            {runs.map((r) => {
              const task = r.action.replace("assistant.", "") as Task;
              const input = (r.input ?? {}) as { company?: string };
              const text = (r.output as { text?: string } | null)?.text ?? "";
              return (
                <li key={r.id}>
                  <details className="group">
                    <summary className="flex cursor-pointer items-center justify-between gap-4 px-4 py-2.5 text-sm hover:bg-muted/40">
                      <span>
                        <span className="font-medium">{TASKS[task]?.label ?? task}</span>
                        {input.company && <span className="text-muted-foreground"> · {input.company}</span>}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {r.status === "error" ? <span className="text-danger">échec</span> : fmt.format(r.startedAt)}
                      </span>
                    </summary>
                    <div className="border-t border-border px-4 py-3">
                      {text ? (
                        <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed">{text}</pre>
                      ) : (
                        <p className="text-sm text-danger">{r.error}</p>
                      )}
                      <div className="mt-3 flex gap-2">
                        {text && <CopyButton text={text} />}
                        <form action={deleteRunAction}>
                          <input type="hidden" name="id" value={r.id} />
                          <Button type="submit" size="sm" variant="ghost">
                            Supprimer
                          </Button>
                        </form>
                      </div>
                    </div>
                  </details>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </>
  );
}
