"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/settings", label: "Connexions" },
  { href: "/settings/message", label: "Message" },
  { href: "/settings/agents", label: "Agents" },
  { href: "/settings/appearance", label: "Apparence" },
];

export function SettingsTabs() {
  const pathname = usePathname();
  return (
    <div className="mb-8 flex gap-5 border-b border-border">
      {TABS.map((t) => (
        <Link
          key={t.href}
          href={t.href}
          className={cn(
            "-mb-px border-b-2 pb-2.5 text-sm transition-colors",
            pathname === t.href
              ? "border-foreground font-medium text-foreground"
              : "border-transparent text-muted-foreground hover:text-foreground",
          )}
        >
          {t.label}
        </Link>
      ))}
    </div>
  );
}
