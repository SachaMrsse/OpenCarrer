import { intlLocale } from "@/lib/i18n/core";
import { getLocale, getT } from "@/lib/i18n/server";
import { ChevronLeft, ChevronRight, Paperclip, PenLine } from "lucide-react";
import Link from "next/link";
import { ComposeForm } from "@/components/inbox/compose-form";
import { ConnectOutlook } from "@/components/inbox/connect-outlook";
import { GmailInbox } from "@/components/inbox/gmail-inbox";
import { gmailInboxState } from "@/lib/email/gmail-inbox";
import { PageHeader } from "@/components/layout/page-header";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/card";
import { PanelToolbar } from "@/components/ui/panel-toolbar";
import { TABLE, TABLE_SHELL, TBODY, TD, TH, THEAD, TR_HOVER } from "@/components/ui/table";
import { requireUser } from "@/lib/auth/session";
import { mailboxAddress, withOutlook } from "@/lib/email/mailbox";
import { listOutlookInbox, microsoftConfigError } from "@/lib/email/microsoft";
import { MissingIntegrationError } from "@/lib/integrations/credentials";
import { cn } from "@/lib/utils";

const when = (iso: string, dl: string) => {
  const d = new Date(iso);
  const today = new Date().toDateString() === d.toDateString();
  return today
    ? d.toLocaleTimeString(dl, { hour: "2-digit", minute: "2-digit" })
    : d.toLocaleDateString(dl, { day: "numeric", month: "short" });
};

export default async function InboxPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; compose?: string; to?: string; subject?: string; p?: string; f?: string }>;
}) {
  const t = await getT();
  const dl = intlLocale(await getLocale());
  const user = await requireUser();
  const sp = await searchParams;
  // Gmail first: only the mails of your contacts and companies, linked to them.
  const gmail = await gmailInboxState(user.id);
  if (gmail !== "missing")
    return (
      <>
        <PageHeader
          eyebrow={t("Boîte mail · Gmail")}
          title={t("Les réponses de tes contacts")}
          description={t(
            "Seulement les mails de tes contacts et des entreprises de ta liste, chacun relié à son entreprise. Le reste de ta boîte n'apparaît jamais ici.",
          )}
        />
        <GmailInbox
          userId={user.id}
          state={gmail}
          address={await mailboxAddress(user.id, "gmail")}
          page={sp.p?.slice(0, 200)}
          unread={sp.f === "unread"}
        />
      </>
    );

  const page = Math.min(Math.max(Number.parseInt(sp.page ?? "0", 10) || 0, 0), 500);
  const header = (
    <PageHeader
      eyebrow={t("Boîte mail · Outlook")}
      title={t("Tes réponses, au même endroit")}
      description={t(
        "Ta boîte de réception Microsoft 365. Robin lit tes mails pour que tu suives les réponses, et n'envoie rien sans ton clic.",
      )}
    />
  );

  const configError = microsoftConfigError();
  if (configError)
    return (
      <>
        {header}
        <ConnectOutlook reason="config" detail={configError} />
      </>
    );
  const address = await mailboxAddress(user.id, "outlook");
  if (!address)
    return (
      <>
        {header}
        <ConnectOutlook reason="missing" />
      </>
    );

  let inbox: Awaited<ReturnType<typeof listOutlookInbox>> | null = null;
  let error: string | null = null;
  let expired = false;
  try {
    inbox = await withOutlook(user.id, (token) => listOutlookInbox(token, page));
  } catch (err) {
    expired = err instanceof MissingIntegrationError;
    error = err instanceof Error ? err.message : t("Boîte de réception illisible.");
  }
  if (expired)
    return (
      <>
        {header}
        <ConnectOutlook reason="expired" />
      </>
    );

  const pageHref = (n: number) => (n > 0 ? `/inbox?page=${n}` : "/inbox");

  return (
    <>
      {header}
      <PanelToolbar
        initial={sp.compose === "1" ? "compose" : undefined}
        aside={
          <span className="inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-surface px-3 text-xs text-muted-foreground">
            <span className="size-1.5 rounded-full bg-success" />
            <span className="text-foreground">{address}</span>
          </span>
        }
        panels={[
          {
            id: "compose",
            label: "Nouveau message",
            icon: <PenLine className="size-4" />,
            primary: true,
            hint: t("Envoyé depuis ton compte Outlook, une copie reste dans tes éléments envoyés."),
            content: <ComposeForm from={address} to={sp.to?.slice(0, 300)} subject={sp.subject?.slice(0, 250)} />,
          },
        ]}
      />

      {error ? (
        <EmptyState title={t("Impossible de lire la boîte de réception")}>{error}</EmptyState>
      ) : inbox && inbox.items.length === 0 ? (
        <EmptyState title={page > 0 ? t("Plus aucun message") : t("Boîte de réception vide")}>
          {page > 0 ? t("Tu es arrivé au bout de ta boîte de réception.") : t("Aucun mail reçu pour l'instant.")}
        </EmptyState>
      ) : (
        inbox && (
          <>
            <div className={TABLE_SHELL}>
              <table className={TABLE}>
                <thead className={THEAD}>
                  <tr>
                    <th className={TH}>{t("De")}</th>
                    <th className={TH}>{t("Objet")}</th>
                    <th className={cn(TH, "text-right")}>{t("Reçu")}</th>
                  </tr>
                </thead>
                <tbody className={TBODY}>
                  {inbox.items.map((m) => (
                    <tr key={m.id} className={cn(TR_HOVER, "relative")}>
                      <td className={cn(TD, "w-56 max-w-56")}>
                        <span className="flex items-center gap-2">
                          <span
                            className={cn("size-1.5 shrink-0 rounded-full", m.isRead ? "bg-transparent" : "bg-primary")}
                            aria-label={m.isRead ? undefined : t("Non lu")}
                          />
                          <span className={cn("truncate", !m.isRead && "font-semibold")} title={m.fromAddress}>
                            {m.fromName}
                          </span>
                        </span>
                      </td>
                      <td className={cn(TD, "max-w-0")}>
                        <Link
                          href={`/inbox/${encodeURIComponent(m.id)}`}
                          className="block truncate after:absolute after:inset-0"
                        >
                          <span className={cn(!m.isRead && "font-semibold")}>{m.subject}</span>
                          <span className="text-muted-foreground"> · {m.preview}</span>
                        </Link>
                      </td>
                      <td className={cn(TD, "w-28 text-right text-xs whitespace-nowrap text-muted-foreground")}>
                        {m.hasAttachments && <Paperclip className="mr-1.5 inline size-3" />}
                        {when(m.receivedAt, dl)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <nav className="mt-4 flex items-center justify-between" aria-label={t("Pages")}>
              <span className="text-xs text-muted-foreground">{t("Page {0}", [page + 1])}</span>
              <div className="flex gap-2">
                {page > 0 && (
                  <Link href={pageHref(page - 1)} className={buttonVariants({ variant: "ghost", size: "sm" })}>
                    <ChevronLeft className="size-4" /> {t("Plus récents")}
                  </Link>
                )}
                {inbox.hasMore && (
                  <Link href={pageHref(page + 1)} className={buttonVariants({ variant: "ghost", size: "sm" })}>
                    {t("Plus anciens")} <ChevronRight className="size-4" />
                  </Link>
                )}
              </div>
            </nav>
          </>
        )
      )}
    </>
  );
}
