"use client";

import { useTransition } from "react";
import { STATUS_LABELS, STATUS_ORDER } from "@/lib/stats/labels";
import type { Status } from "@/lib/stats/funnel";
import { laneOf } from "@/lib/stats/pipeline";
import { LANE_TONE } from "./lane-tone";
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
        "ui-select h-7 appearance-none rounded-md border bg-surface pr-7 pl-2 text-xs disabled:opacity-50",
        LANE_TONE[laneOf(status)].field,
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
