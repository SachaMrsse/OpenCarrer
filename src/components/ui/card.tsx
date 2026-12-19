import { HalftoneRobin } from "@/components/brand/halftone-robin";
import { cn } from "@/lib/utils";

/** Light paper surface with a soft edge: the base container of the app. */
export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("rounded-2xl bg-surface ring-1 ring-border/60", className)} {...props} />;
}

/** Shown when a list is empty: says why, and what to do next. */
export function EmptyState({
  title,
  children,
  action,
  className,
}: {
  title: string;
  children?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "relative flex min-h-40 flex-col items-start gap-3 overflow-hidden rounded-2xl bg-surface/70 p-8 ring-1 ring-border/50",
        className,
      )}
    >
      {/* The robin waits with you: a faint halftone print in the corner. */}
      <HalftoneRobin
        mono
        coarse
        className="pointer-events-none absolute -right-2 -bottom-6 w-36 text-foreground opacity-[0.09]"
      />
      <p className="relative text-sm font-medium">{title}</p>
      {children && <div className="relative max-w-md text-sm text-muted-foreground">{children}</div>}
      {action && <div className="relative">{action}</div>}
    </div>
  );
}
