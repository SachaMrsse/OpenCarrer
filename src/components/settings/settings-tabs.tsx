"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/settings", label: "Key & Connect" },
  { href: "/settings/prospecting", label: "Prospection" },
  { href: "/settings/message", label: "Message" },
  { href: "/settings/agents", label: "Agents" },
  { href: "/settings/appearance", label: "Apparence" },
];

export function SettingsTabs() {
  const pathname = usePathname();
  return (
    <div className="mb-8 flex gap-1">
      {TABS.map((t) => (
        <Link
          key={t.href}
          href={t.href}
          className={cn(
            "rounded-full px-3.5 py-1.5 text-sm transition-colors",
            pathname === t.href
              ? "bg-foreground font-medium text-background"
              : "text-muted-foreground hover:bg-muted hover:text-foreground",
          )}
        >
          {t.label}
        </Link>
      ))}
    </div>
  );
}
