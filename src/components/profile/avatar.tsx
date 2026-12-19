import { cn } from "@/lib/utils";

/** Round photo, or the initials on the robin orange when there is none. */
export function Avatar({ name, image, className }: { name: string; image?: string | null; className?: string }) {
  const initials =
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]!.toUpperCase())
      .join("") || "?";
  return image ? (
    // eslint-disable-next-line @next/next/no-img-element -- a small data URL, nothing to optimise
    <img src={image} alt="" className={cn("rounded-full object-cover", className)} />
  ) : (
    <span
      className={cn(
        "inline-grid place-items-center rounded-full bg-primary font-medium text-primary-foreground",
        className,
      )}
    >
      {initials}
    </span>
  );
}
