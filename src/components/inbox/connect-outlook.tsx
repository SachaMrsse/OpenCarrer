import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/card";

/** Shown when Outlook is not connected, expired, or not configured on this server. */
export function ConnectOutlook({ reason, detail }: { reason: "missing" | "expired" | "config"; detail?: string }) {
  const text = {
    missing: "Connecte ton compte Microsoft 365 (école ou entreprise) pour lire tes mails et répondre depuis Robin.",
    expired: "Ta session Microsoft a expiré. Reconnecte-toi : rien n'est perdu.",
    config: `Ce serveur n'a pas encore d'application Microsoft Entra. ${detail ?? ""} Suis docs/integrations.md, puis relance Robin.`,
  }[reason];
  return (
    <EmptyState
      title={reason === "expired" ? "Reconnecte Outlook" : "Outlook n'est pas connecté"}
      action={
        reason !== "config" && (
          <Link href="/api/oauth/microsoft/start" className={buttonVariants({ variant: "ink", size: "md" })}>
            {reason === "expired" ? "Se reconnecter avec Microsoft" : "Se connecter avec Microsoft"}
          </Link>
        )
      }
    >
      {text}
    </EmptyState>
  );
}
