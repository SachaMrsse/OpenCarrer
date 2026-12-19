"use client";

import { useT } from "@/lib/i18n/client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { useState } from "react";
import { Logo } from "@/components/brand/logo";
import { AccountMenu } from "./account-menu";
import { SidebarSearch } from "./sidebar-search";
import { NAV, TOOLS_NAV, type NavItem } from "@/lib/navigation";
import { cn } from "@/lib/utils";

function NavLink({ item, active, small }: { item: NavItem; active: boolean; small?: boolean }) {
  const t = useT();
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "group flex items-center gap-3 rounded-xl px-3 transition-colors",
        small ? "py-1.5 text-[13px]" : "py-2 text-sm",
        active ? "bg-foreground text-background" : "text-muted-foreground hover:bg-muted hover:text-foreground",
      )}
    >
      <Icon className={cn("shrink-0", small ? "size-3.5" : "size-4")} strokeWidth={1.75} />
      <span className="min-w-0">
        <span className={cn("block", active && "font-medium")}>{t(item.label)}</span>
        {item.hint && !small && (
          <span
            className={cn("block truncate text-[11px]", active ? "text-background/60" : "text-muted-foreground/70")}
          >
            {t(item.hint)}
          </span>
        )}
      </span>
    </Link>
  );
}

export function Sidebar({
  userName,
  userEmail,
  userImage,
}: {
  userName: string;
  userEmail: string;
  userImage?: string | null;
}) {
  const t = useT();
  const pathname = usePathname();
  const isActive = (item: NavItem) =>
    item.href === "/"
      ? pathname === "/"
      : [item.href, ...(item.match ?? [])].some((h) => pathname === h || pathname.startsWith(h + "/"));
  const inTools = TOOLS_NAV.some(isActive);
  const [toolsOpen, setToolsOpen] = useState(inTools);
  // Arriving on a tool opens the group; the button can still fold it afterwards.
  const [seenTools, setSeenTools] = useState(inTools);
  if (inTools !== seenTools) {
    setSeenTools(inTools);
    if (inTools) setToolsOpen(true);
  }

  return (
    <aside className="sticky top-0 flex h-screen w-64 shrink-0 flex-col px-4 py-6">
      <Link href="/" className="mb-7 flex items-center gap-2 px-3" aria-label={t("Robin, accueil")}>
        <Logo className="text-[28px]" />
      </Link>

      <SidebarSearch />

      <nav aria-label={t("Navigation principale")} className="flex flex-col gap-1">
        {NAV.map((item) => (
          <NavLink key={item.href} item={item} active={isActive(item)} />
        ))}
      </nav>

      <nav aria-label={t("Outils")} className="mt-6 flex flex-col gap-0.5">
        <button
          type="button"
          onClick={() => setToolsOpen((o) => !o)}
          aria-expanded={toolsOpen}
          className="eyebrow mb-1 flex items-center gap-1.5 rounded-lg px-3 py-1 text-left text-[10px] hover:text-foreground"
        >
          {t("Outils")}
          <ChevronRight className={cn("size-3 transition-transform", toolsOpen && "rotate-90")} strokeWidth={2} />
        </button>
        {toolsOpen && TOOLS_NAV.map((item) => <NavLink key={item.href} item={item} active={isActive(item)} small />)}
      </nav>

      <div className="flex-1" />

      <div aria-hidden className="rule-dots mx-3 mb-3" />
      <AccountMenu name={userName} email={userEmail} image={userImage} />
    </aside>
  );
}
