import { getT } from "@/lib/i18n/server";
/** Shown while Microsoft Graph answers. */
export default async function Loading() {
  const t = await getT();
  return (
    <div aria-busy="true" aria-live="polite" className="animate-pulse space-y-3 pt-40">
      <span className="sr-only">{t("Chargement de la boîte de réception…")}</span>
      {Array.from({ length: 8 }, (_, i) => (
        <div key={i} className="h-11 rounded-lg bg-muted/60" />
      ))}
    </div>
  );
}
