import { getT } from "@/lib/i18n/server";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/card";

/** Shown when Outlook is not connected, expired, or not configured on this server. */
export async function ConnectOutlook({
  reason,
  detail,
}: {
  reason: "missing" | "expired" | "config";
  detail?: string;
}) {
  const t = await getT();
  const text = {
    missing: t("Connecte ton compte Microsoft 365 (école ou entreprise) pour lire tes mails et répondre depuis Robin."),
    expired: t("Ta session Microsoft a expiré. Reconnecte-toi : rien n'est perdu."),
    config: t(
      "Ce serveur n'a pas encore d'application Microsoft Entra. {0} Suis docs/integrations.md, puis relance Robin.",
      [detail ?? ""],
    ),
  }[reason];
  return (
    <EmptyState
      title={reason === "expired" ? "Reconnecte Outlook" : t("Outlook n'est pas connecté")}
      action={
        reason !== "config" && (
          <Link href="/api/oauth/microsoft/start" className={buttonVariants({ variant: "ink", size: "md" })}>
            {reason === "expired" ? t("Se reconnecter avec Microsoft") : t("Se connecter avec Microsoft")}
          </Link>
        )
      }
    >
      {text}
    </EmptyState>
  );
}
