"use client";

import { Star } from "lucide-react";
import { useTransition } from "react";
import { toggleFollowAction } from "@/app/(app)/companies/actions";
import { cn } from "@/lib/utils";

export function FollowButton({ id, following, withLabel }: { id: string; following: boolean; withLabel?: boolean }) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      aria-pressed={following}
      aria-label={following ? "Ne plus suivre" : "Suivre"}
      onClick={() => start(() => toggleFollowAction(id, !following))}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md text-sm transition-colors disabled:opacity-50",
        withLabel && "h-8 border border-border px-3 hover:bg-muted",
        following ? "text-warning" : "text-muted-foreground hover:text-foreground",
      )}
    >
      <Star className={cn("size-4", following && "fill-current")} />
      {withLabel && (following ? "Suivie" : "Suivre")}
    </button>
  );
}
