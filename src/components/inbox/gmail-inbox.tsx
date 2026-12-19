import { intlLocale } from "@/lib/i18n/core";
import { getLocale, getT } from "@/lib/i18n/server";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/card";
import { TABLE, TABLE_SHELL, TBODY, TD, TH, THEAD, TR_HOVER } from "@/components/ui/table";
import { listTrackedMail } from "@/lib/email/gmail-inbox";
import { cn } from "@/lib/utils";

const when = (iso: string, dl: string) => {
  const d = new Date(iso);
  return new Date().toDateString() === d.toDateString()
    ? d.toLocaleTimeString(dl, { hour: "2-digit", minute: "2-digit" })
    : d.toLocaleDateString(dl, { day: "numeric", month: "short" });
};

const chip = (active: boolean) =>
  cn(
    "rounded-full px-3 py-1 text-xs transition-colors",
    active ? "bg-foreground text-background" : "bg-muted/70 text-muted-foreground hover:text-foreground",
  );

/** Replies from the user's contacts and companies only, each linked to its company. */
export async function GmailInbox({
  userId,
  state,
  address,
  page,
  unread,
}: {
  userId: string;
  state: "ready" | "needs_read";
  address: string | null;
  page?: string;
  unread: boolean;
}) {
  const t = await getT();
  const dl = intlLocale(await getLocale());
  if (state === "needs_read")
    return (
      <EmptyState
        title={t("Autorise Robin à lire tes réponses")}
        action={
          <Link href="/api/oauth/google/start" className={buttonVariants({ variant: "ink", size: "md" })}>
            {t("Autoriser avec Google")}
          </Link>
        }
      >
        {t(
          "Ta boîte {0} est connectée pour envoyer, pas encore pour lire. Accepte « Consulter vos e-mails » : Robin n'affichera que les mails de tes contacts et des entreprises de ta liste, jamais le reste.",
          [address ?? "Gmail"],
        )}
      </EmptyState>
    );

  let data: Awaited<ReturnType<typeof listTrackedMail>> | null = null;
  let error: string | null = null;
  try {
    data = await listTrackedMail(userId, { pageToken: page, unread });
  } catch (err) {
    error = err instanceof Error ? err.message : t("Boîte de réception illisible.");
  }

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <Link href="/inbox" className={chip(!unread)}>
            {t("Toutes")}
          </Link>
          <Link href="/inbox?f=unread" className={chip(unread)}>
            {t("Non lues")}
          </Link>
        </div>
        <span className="inline-flex items-center gap-2 text-xs text-muted-foreground">
          <span className="size-1.5 rounded-full bg-success" />
          {t("{0} · seulement tes contacts{1}", [
            address,
            data ? ` (${t("{0} expéditeurs suivis", [data.tracked])})` : "",
          ])}
        </span>
      </div>

      {error ? (
        <EmptyState title={t("Impossible de lire la boîte")}>{error}</EmptyState>
      ) : data && data.tracked === 0 ? (
        <EmptyState title={t("Aucun contact à suivre")}>
          {t("Ajoute des contacts avec un email (Prospection, tour 2) : leurs réponses apparaîtront ici.")}
        </EmptyState>
      ) : data && data.items.length === 0 ? (
        <EmptyState title={unread ? t("Tout est lu") : t("Pas encore de réponse")}>
          {unread
            ? t("Aucun mail non lu de tes contacts.")
            : t("Aucun mail de tes contacts ou de tes entreprises pour l'instant.")}
        </EmptyState>
      ) : (
        data && (
          <>
            <div className={TABLE_SHELL}>
              <table className={TABLE}>
                <thead className={THEAD}>
                  <tr>
                    <th className={TH}>{t("De")}</th>
                    <th className={TH}>{t("Entreprise")}</th>
                    <th className={TH}>{t("Objet")}</th>
                    <th className={cn(TH, "text-right")}>{t("Reçu")}</th>
                  </tr>
                </thead>
                <tbody className={cn(TBODY, "stagger")}>
                  {data.items.map((m) => (
                    <tr key={m.id} className={cn(TR_HOVER, "relative")}>
                      <td className={cn(TD, "w-48 max-w-48")}>
                        <span className="flex items-center gap-2">
                          <span
                            className={cn("size-1.5 shrink-0 rounded-full", m.unread ? "bg-primary" : "bg-transparent")}
                            aria-label={m.unread ? t("Non lu") : undefined}
                          />
                          <span className={cn("truncate", m.unread && "font-semibold")} title={m.fromAddress}>
                            {m.fromName}
                          </span>
                        </span>
                      </td>
                      <td className={cn(TD, "w-40 max-w-40")}>
                        {m.company ? (
                          <Link
                            href={`/companies/${m.company.id}`}
                            className="relative z-10 truncate text-primary hover:underline"
                          >
                            {m.company.name}
                          </Link>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </td>
                      <td className={cn(TD, "max-w-0")}>
                        <Link href={`/inbox/g_${m.id}`} className="block truncate after:absolute after:inset-0">
                          <span className={cn(m.unread && "font-semibold")}>{m.subject}</span>
                          <span className="text-muted-foreground"> · {m.snippet}</span>
                        </Link>
                      </td>
                      <td className={cn(TD, "w-24 text-right text-xs whitespace-nowrap text-muted-foreground")}>
                        {when(m.receivedAt, dl)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <nav className="mt-4 flex justify-end gap-2" aria-label={t("Pages")}>
              {page && (
                <Link
                  href={unread ? "/inbox?f=unread" : "/inbox"}
                  className={buttonVariants({ variant: "ghost", size: "sm" })}
                >
                  {t("Plus récents")}
                </Link>
              )}
              {data.next && (
                <Link
                  href={`/inbox?${new URLSearchParams({ ...(unread ? { f: "unread" } : {}), p: data.next })}`}
                  className={buttonVariants({ variant: "ghost", size: "sm" })}
                >
                  {t("Plus anciens")}
                </Link>
              )}
            </nav>
          </>
        )
      )}
    </>
  );
}
