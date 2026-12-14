"use client";

import { useActionState } from "react";
import type { ActionResult } from "@/lib/action-result";
import { cn } from "@/lib/utils";
import { Button } from "./button";

type Action = (prev: ActionResult, form: FormData) => Promise<ActionResult>;

/** A form bound to a server action, with a pending state and the result message. */
export function ActionForm({
  action,
  children,
  submit,
  pendingLabel,
  variant = "secondary",
  className,
  hidden,
}: {
  action: Action;
  children?: React.ReactNode;
  submit: string;
  pendingLabel?: string;
  variant?: "primary" | "ink" | "secondary" | "ghost" | "danger";
  className?: string;
  hidden?: Record<string, string>;
}) {
  const [state, formAction, pending] = useActionState(action, null);
  return (
    <form action={formAction} className={cn("space-y-3", className)}>
      {hidden && Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      {children}
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" size="sm" variant={variant} disabled={pending}>
          {pending ? (pendingLabel ?? "…") : submit}
        </Button>
        {state && !pending && (
          <span role="status" className={cn("text-xs", state.ok ? "text-success" : "text-danger")}>
            {state.message}
          </span>
        )}
      </div>
    </form>
  );
}
