/** Imports without a job title store "À compléter": show it as missing, not as a real title. */
const NO_TITLE = "À compléter";

export function JobTitle({ title }: { title: string }) {
  if (!title || title === NO_TITLE) return <span className="text-muted-foreground/70 italic">Poste à préciser</span>;
  return <>{title}</>;
}

/** True when the application has a real job title (not the import placeholder). */
export function hasTitle(title: string | null | undefined): boolean {
  return Boolean(title) && title !== NO_TITLE;
}
