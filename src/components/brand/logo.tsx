import { HalftoneR } from "@/components/brand/r-mark";
import { cn } from "@/lib/utils";

/** Logo: "Robin" whose R is printed in robin-orange halftone dots. No tile, no box. */
export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-baseline font-display leading-none", className)}>
      <span className="sr-only">Robin</span>
      <HalftoneR small className="animate-ink h-[0.76em] w-auto text-primary" />
      <span aria-hidden="true" className="ml-[0.02em]">
        obin
      </span>
    </span>
  );
}
