import { Search } from "lucide-react";

/** Plain GET form: works without JavaScript, keeps the query in the URL. */
export function SearchBox({ defaultValue, placeholder }: { defaultValue?: string; placeholder: string }) {
  return (
    <form className="relative w-72">
      <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
      <input
        name="q"
        defaultValue={defaultValue}
        placeholder={placeholder}
        className="h-9 w-full rounded-md border border-border bg-surface pl-8 pr-3 text-sm placeholder:text-muted-foreground/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
      />
    </form>
  );
}
