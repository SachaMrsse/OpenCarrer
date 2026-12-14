"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { useEffect, useRef } from "react";
import { ACCOUNT_NAV, NAV, type NavItem } from "@/lib/navigation";
import { cn } from "@/lib/utils";

function NavLink({ item, active }: { item: NavItem; active: boolean }) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex items-center gap-2.5 rounded-md px-2 py-1.5 text-sm transition-colors",
        active
          ? "bg-muted font-medium text-foreground"
          : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
      )}
    >
      <Icon className="size-4" strokeWidth={1.75} />
      {item.label}
    </Link>
  );
}

export function Sidebar({ userName }: { userName: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const searchRef = useRef<HTMLInputElement>(null);
  const isActive = (item: NavItem) =>
    item.href === "/"
      ? pathname === "/"
      : [item.href, ...(item.match ?? [])].some((h) => pathname === h || pathname.startsWith(h + "/"));

  // Cmd/Ctrl+K focuses the global search from anywhere.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <aside className="sticky top-0 flex h-screen w-60 shrink-0 flex-col border-r border-border bg-surface px-3 py-5">
      <Link href="/" className="mb-5 flex items-center gap-2 px-2">
        <span className="size-2.5 rounded-full bg-primary" />
        <span className="text-sm font-semibold tracking-tight">Career OS</span>
      </Link>

      <form
        role="search"
        className="relative mb-5"
        onSubmit={(e) => {
          e.preventDefault();
          const q = searchRef.current?.value.trim();
          if (q) router.push(`/search?q=${encodeURIComponent(q)}`);
        }}
      >
        <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
        <input
          ref={searchRef}
          name="q"
          aria-label="Rechercher"
          placeholder="Rechercher"
          className="h-8 w-full rounded-md border border-border bg-background pl-8 pr-10 text-sm placeholder:text-muted-foreground/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
        />
        <kbd className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 rounded border border-border px-1 font-sans text-[10px] text-muted-foreground">
          ⌘K
        </kbd>
      </form>

      <nav aria-label="Navigation principale" className="flex flex-1 flex-col gap-0.5">
        {NAV.map((item) => (
          <NavLink key={item.href} item={item} active={isActive(item)} />
        ))}
      </nav>

      <nav aria-label="Compte" className="flex flex-col gap-0.5 border-t border-border pt-3">
        <p className="mb-1 truncate px-2 text-[11px] font-medium uppercase tracking-wide text-muted-foreground/80">
          {userName}
        </p>
        {ACCOUNT_NAV.map((item) => (
          <NavLink key={item.href} item={item} active={isActive(item)} />
        ))}
      </nav>
    </aside>
  );
}
