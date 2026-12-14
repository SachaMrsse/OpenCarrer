"use client";

import { ExternalLink, Paperclip, Send } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  finishOutreachAction,
  prepareOutreachAction,
  skipOutreachAction,
  verifyOutreachAddressAction,
  type PreparedEmail,
} from "@/app/(app)/spontaneous/actions";
import { EmailStatus } from "@/components/crm/email-status";
import { Monogram } from "@/components/folder/monogram";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/card";
import { Input, Label, Textarea } from "@/components/ui/input";
import { tierLabel } from "@/lib/outreach/tiers";
import { cn } from "@/lib/utils";

export interface QueueItem {
  companyId: string;
  name: string;
  tier: string | null;
  priority: string | null;
  contactId: string;
  fullName: string;
  title: string | null;
  email: string;
  emailStatus: string;
  linkedinUrl: string | null;
}

/** Addresses worth a check before sending: built from the company's pattern, not seen anywhere. */
const UNSURE = ["guessed", "unknown"];

/**
 * One company at a time: prepare the email (template + hook from the company's news),
 * read it, then send it now, put it in the mailbox drafts, or skip.
 */
export function OutreachQueue({ items }: { items: QueueItem[] }) {
  const router = useRouter();
  const [done, setDone] = useState<string[]>([]);
  const [opened, setMail] = useState<(PreparedEmail & { companyId: string }) | null>(null);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  const left = items.filter((i) => !done.includes(i.companyId));
  const current = left[0];

  function next(companyId: string, text: string) {
    setDone((d) => [...d, companyId]);
    setMail(null);
    setNotice({ ok: true, text });
    router.refresh();
  }

  function run(fn: () => Promise<{ ok: boolean; message?: string } | PreparedEmail>, onOk?: (r: never) => void) {
    const forCompany = current!.companyId;
    setNotice(null);
    start(async () => {
      const r = await fn();
      if ("draftId" in r) setMail({ ...r, companyId: forCompany });
      else if (!r.ok) setNotice({ ok: false, text: r.message ?? "Erreur." });
      else onOk?.(r as never);
    });
  }

  if (!current)
    return (
      <EmptyState title={items.length ? "Tout est traité pour ces filtres" : "Personne à qui écrire pour l'instant"}>
        Une entreprise arrive ici quand CarIn connaît l&apos;adresse d&apos;un décideur (Talent Acquisition ou RH
        d&apos;abord). Lance « Trouver les décideurs » pour en ajouter.
      </EmptyState>
    );

  // A draft only shows under the company it was written for (the list can change after a refresh).
  const mail = opened?.companyId === current.companyId ? opened : null;
  const unsure = UNSURE.includes(current.emailStatus);

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_260px]">
      <section className="rounded-xl border border-border bg-surface p-6 shadow-paper">
        <div className="flex items-start justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <Monogram name={current.name} />
            <div className="min-w-0">
              <h2 className="truncate font-serif text-3xl leading-none">{current.name}</h2>
              <p className="mt-1.5 font-mono text-[11px] tracking-wider text-muted-foreground uppercase">
                {[current.tier && tierLabel(current.tier), current.priority && `Priorité ${current.priority}`]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            </div>
          </div>
          <span className="shrink-0 font-mono text-[11px] text-muted-foreground tabular-nums">
            {done.length + 1} / {items.length}
          </span>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg bg-muted/60 px-4 py-3 text-sm">
          <span className="font-medium">{current.fullName}</span>
          {current.title && <span className="text-muted-foreground">{current.title}</span>}
          <span className="font-mono text-xs">{current.email}</span>
          <EmailStatus status={current.emailStatus} />
          {current.linkedinUrl && (
            <a
              href={current.linkedinUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
            >
              LinkedIn <ExternalLink className="size-3" />
            </a>
          )}
        </div>
        {unsure && (
          <p className="mt-3 flex flex-wrap items-center gap-2 text-xs text-warning">
            Adresse supposée d&apos;après le format de l&apos;entreprise : vérifie-la avant d&apos;envoyer.
            <Button
              size="sm"
              variant="ghost"
              className="h-6 px-2 text-xs"
              disabled={pending}
              onClick={() =>
                run(
                  () => verifyOutreachAddressAction(current.contactId),
                  (r: { message: string }) => {
                    setNotice({ ok: true, text: r.message });
                    router.refresh();
                  },
                )
              }
            >
              Vérifier avec Hunter (0,5 crédit)
            </Button>
          </p>
        )}

        {!mail ? (
          <div className="mt-6 flex flex-wrap gap-2">
            <Button
              variant="ink"
              disabled={pending}
              onClick={() => run(() => prepareOutreachAction(current.companyId))}
            >
              {pending ? "Préparation…" : "Préparer le message"}
            </Button>
            <Button
              disabled={pending}
              onClick={() =>
                run(
                  () => skipOutreachAction(current.companyId),
                  () => next(current.companyId, `${current.name} passée.`),
                )
              }
            >
              Passer
            </Button>
          </div>
        ) : (
          <form
            className="mt-6 space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              const intent = (e.nativeEvent as SubmitEvent).submitter?.getAttribute("value") as "send" | "draft";
              const f = new FormData(e.currentTarget);
              run(
                () =>
                  finishOutreachAction({
                    draftId: mail.draftId,
                    to: String(f.get("to")),
                    subject: String(f.get("subject")),
                    body: String(f.get("body")),
                    intent,
                  }),
                (r: { message: string }) => next(current.companyId, r.message),
              );
            }}
          >
            <div className="grid gap-3 sm:grid-cols-[1fr_2fr]">
              <div className="space-y-1.5">
                <Label htmlFor="to">À</Label>
                <Input id="to" name="to" type="email" defaultValue={mail.to} required />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="subject">Objet</Label>
                <Input id="subject" name="subject" defaultValue={mail.subject} required />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="body">Message</Label>
              <Textarea id="body" name="body" defaultValue={mail.body} rows={14} required className="leading-relaxed" />
            </div>
            <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
              {mail.attachments.length === 0 ? (
                <span className="text-warning">Aucune pièce jointe : ajoute ton CV dans Profil.</span>
              ) : (
                mail.attachments.map((a) => (
                  <span key={a} className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-1">
                    <Paperclip className="size-3" /> {a}
                  </span>
                ))
              )}
            </div>
            {mail.news.length > 0 && (
              <p className="text-xs text-muted-foreground">
                Accroche écrite à partir de :{" "}
                {mail.news.map((n, i) => (
                  <a key={n.url} href={n.url} target="_blank" rel="noreferrer" className="underline">
                    {i > 0 && ", "}
                    {n.title}
                  </a>
                ))}
                . Relis-la : c&apos;est la partie à vérifier.
              </p>
            )}
            <div className="flex flex-wrap gap-2 border-t border-border pt-4">
              <Button type="submit" value="send" variant="ink" disabled={pending}>
                <Send className="size-4" /> {pending ? "Envoi…" : "Envoyer"}
              </Button>
              <Button type="submit" value="draft" disabled={pending}>
                Mettre en brouillon
              </Button>
              <Button
                type="button"
                variant="ghost"
                disabled={pending}
                onClick={() =>
                  run(
                    () => skipOutreachAction(current.companyId),
                    () => next(current.companyId, `${current.name} passée.`),
                  )
                }
              >
                Passer
              </Button>
            </div>
          </form>
        )}
        {notice && (
          <p role="status" className={cn("mt-4 text-sm", notice.ok ? "text-success" : "text-danger")}>
            {notice.text}
          </p>
        )}
      </section>

      <aside>
        <p className="eyebrow mb-3">Ensuite</p>
        <ol className="space-y-1.5">
          {left.slice(1, 9).map((i) => (
            <li key={i.companyId} className="flex items-center justify-between gap-2 text-sm">
              <span className="truncate">{i.name}</span>
              <span className="shrink-0 font-mono text-[10.5px] text-muted-foreground">{i.priority ?? ""}</span>
            </li>
          ))}
          {left.length > 9 && <li className="text-xs text-muted-foreground">et {left.length - 9} autres</li>}
        </ol>
      </aside>
    </div>
  );
}
