import { cn } from "@/lib/utils";

/** "● EN DIRECT  text" pill. Use only for real, current numbers. */
export function LivePill({
  label = "En direct",
  children,
  className,
}: {
  label?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 rounded-lg border border-primary/15 bg-primary/5 py-1 pr-3 pl-1 text-sm",
        className,
      )}
    >
      <span className="inline-flex items-center gap-1.5 rounded-md bg-danger px-2 py-0.5 font-mono text-[10px] tracking-widest text-white uppercase">
        <span className="size-1.5 animate-pulse rounded-full bg-white" />
        {label}
      </span>
      <span className="text-primary">{children}</span>
    </span>
  );
}
