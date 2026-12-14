import { Check } from "lucide-react";
import Link from "next/link";
import type { OnboardingStep } from "@/lib/data/onboarding";
import { cn } from "@/lib/utils";

export function Onboarding({ steps }: { steps: OnboardingStep[] }) {
  const done = steps.filter((s) => s.done).length;
  return (
    <section className="mb-10 rounded-lg border border-border bg-surface p-5">
      <div className="mb-4 flex items-baseline justify-between">
        <h2 className="text-sm font-medium">Bien démarrer</h2>
        <span className="text-xs text-muted-foreground tabular-nums">
          {done} / {steps.length}
        </span>
      </div>
      <div className="mb-4 h-1 overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-primary transition-all"
          style={{ width: `${(done / steps.length) * 100}%` }}
        />
      </div>
      <ol className="grid gap-1 sm:grid-cols-2 lg:grid-cols-3">
        {steps.map((s) => (
          <li key={s.id}>
            <Link
              href={s.href}
              className={cn(
                "flex gap-3 rounded-md p-2.5 transition-colors hover:bg-muted/60",
                s.done && "pointer-events-none",
              )}
            >
              <span
                className={cn(
                  "mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border",
                  s.done ? "border-success bg-success text-white" : "border-border",
                )}
              >
                {s.done && <Check className="size-3" strokeWidth={3} />}
              </span>
              <span>
                <span className={cn("block text-sm", s.done && "text-muted-foreground line-through")}>
                  {s.label}
                  {s.optional && <span className="ml-1.5 text-xs text-muted-foreground no-underline">optionnel</span>}
                </span>
                {!s.done && <span className="block text-xs text-muted-foreground">{s.hint}</span>}
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}
