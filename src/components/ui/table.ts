// One table look for every list (Candidatures, Spontanées, Contacts, Entreprises).
export const TABLE_SHELL = "overflow-x-auto rounded-2xl bg-surface ring-1 ring-border/60";
export const TABLE = "w-full text-left text-sm";
export const THEAD = "border-b border-dotted border-border";
export const TH =
  "px-4 py-3 text-left font-mono text-[10px] font-normal tracking-widest whitespace-nowrap text-muted-foreground uppercase";
// Dotted separators: the halftone version of a line, quieter than a hard rule.
export const TBODY = "divide-y divide-dotted divide-border";
export const TD = "px-4 py-3";
export const TR_HOVER = "group align-top hover:bg-muted/40";

/** Small icon action in a table row (search, edit, enrich). */
export const ICON_BTN =
  "grid size-8 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-30";
