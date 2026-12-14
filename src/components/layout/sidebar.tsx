"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV } from "@/lib/navigation";
import { cn } from "@/lib/utils";

export function Sidebar({ userName }: { userName: string }) {
  const pathname = usePathname();
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <aside className="sticky top-0 flex h-screen w-56 shrink-0 flex-col border-r border-border bg-surface px-3 py-5">
      <Link href="/" className="mb-8 flex items-center gap-2 px-2">
        <span className="size-2.5 rounded-full bg-primary" />
        <span className="text-sm font-semibold tracking-tight">Career OS</span>
      </Link>
      <nav className="flex flex-1 flex-col gap-0.5">
        {NAV.map(({ href, label, icon: Icon, phase }) => (
          <Link
            key={href}
            href={href}
            className={cn(
              "flex items-center gap-2.5 rounded-md px-2 py-1.5 text-sm transition-colors",
              isActive(href)
                ? "bg-muted font-medium text-foreground"
                : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
            )}
          >
            <Icon className="size-4" strokeWidth={1.75} />
            <span className="flex-1">{label}</span>
            {phase > 1 && <span className="text-[10px] text-muted-foreground/70">bientôt</span>}
          </Link>
        ))}
      </nav>
      <div className="truncate px-2 text-xs text-muted-foreground">{userName}</div>
    </aside>
  );
}
