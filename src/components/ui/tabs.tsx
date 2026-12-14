import Link from "next/link";
import { cn } from "@/lib/utils";

export interface TabItem {
  href: string | { pathname: string; query?: Record<string, string> };
  label: string;
  count?: number;
  active: boolean;
}

/** URL-driven tabs (no client state): each tab is a link, so views are shareable. */
export function Tabs({ items, className }: { items: TabItem[]; className?: string }) {
  return (
    <div role="tablist" className={cn("mb-6 flex gap-6 border-b border-border", className)}>
      {items.map((t) => (
        <Link
          key={t.label}
          href={t.href}
          role="tab"
          aria-selected={t.active}
          className={cn(
            "-mb-px border-b-2 pb-2 text-sm transition-colors",
            t.active
              ? "border-foreground font-medium text-foreground"
              : "border-transparent text-muted-foreground hover:text-foreground",
          )}
        >
          {t.label}
          {t.count != null && <span className="ml-1.5 tabular-nums text-muted-foreground">{t.count}</span>}
        </Link>
      ))}
    </div>
  );
}
