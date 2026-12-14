"use client";

import { useTransition } from "react";
import { STATUS_LABELS, STATUS_ORDER } from "@/lib/stats/labels";
import type { Status } from "@/lib/stats/funnel";
import { cn } from "@/lib/utils";

/** Changes an application's status as soon as a value is picked. */
export function StatusSelect({
  id,
  status,
  action,
  className,
}: {
  id: string;
  status: Status;
  action: (id: string, status: Status) => Promise<void>;
  className?: string;
}) {
  const [pending, start] = useTransition();
  return (
    <select
      aria-label="Statut"
      defaultValue={status}
      disabled={pending}
      onChange={(e) => start(() => action(id, e.target.value as Status))}
      className={cn(
        "ui-select appearance-none pr-7 h-7 rounded-md border border-border bg-surface pl-2 text-xs disabled:opacity-50",
        className,
      )}
    >
      {STATUS_ORDER.map((s) => (
        <option key={s} value={s}>
          {STATUS_LABELS[s]}
        </option>
      ))}
    </select>
  );
}
