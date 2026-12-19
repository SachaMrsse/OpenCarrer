/** Shown while Microsoft Graph answers. */
export default function Loading() {
  return (
    <div aria-busy="true" aria-live="polite" className="animate-pulse space-y-3 pt-40">
      <span className="sr-only">Chargement de la boîte de réception…</span>
      {Array.from({ length: 8 }, (_, i) => (
        <div key={i} className="h-11 rounded-lg bg-muted/60" />
      ))}
    </div>
  );
}
