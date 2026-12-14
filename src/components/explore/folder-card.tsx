import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

/** A career track as a paper folder, in the spirit of a book cover. Colors come from --track-N tokens. */
export function FolderCard({
  href,
  title,
  cover,
  tone,
  points,
  stats,
  status,
}: {
  href: string;
  title: string;
  /** Words printed on the cover. */
  cover: string;
  tone: number;
  points: string[];
  stats?: string;
  status?: string;
}) {
  const t = (tone % 6) + 1;
  const mono = t % 2 === 0;
  return (
    <Link
      href={href}
      className="group flex flex-col rounded-2xl p-6 transition-transform duration-200 hover:-translate-y-0.5"
      style={{ background: `var(--track-${t}-bg)` }}
    >
      <div className="relative mb-6 mr-4 aspect-[4/5] max-w-56">
        {/* folder tab */}
        <div
          className="absolute top-6 -right-3 h-2/5 w-5 rounded-r-lg"
          style={{ background: `var(--track-${t}-ink)`, filter: "brightness(0.92)" }}
        />
        <div
          className="relative flex h-full flex-col justify-between overflow-hidden rounded-lg p-4 shadow-sm ring-1 ring-black/5"
          style={{ background: `var(--track-${t}-ink)` }}
        >
          <div
            className="pointer-events-none absolute inset-0 opacity-20"
            style={{
              backgroundImage: "repeating-linear-gradient(135deg, rgba(255,255,255,.5) 0 1px, transparent 1px 9px)",
            }}
          />
          <span className="relative self-end font-mono text-[10px] tracking-widest text-white/80">ROSS</span>
          <p
            className={cn(
              "relative text-white drop-shadow-sm",
              mono
                ? "font-mono text-xl leading-tight uppercase"
                : "text-3xl leading-[0.95] font-semibold tracking-tight",
            )}
          >
            {cover}
          </p>
        </div>
      </div>
      {status && (
        <span className="mb-2 self-start rounded bg-white/60 px-2 py-0.5 font-mono text-[10px] tracking-widest text-foreground/70 uppercase dark:bg-black/30">
          {status}
        </span>
      )}
      <h3 className="text-xl font-semibold tracking-tight">{title}</h3>
      <ul className="mt-3 space-y-1.5 text-sm text-foreground/80">
        {points.map((p) => (
          <li key={p} className="flex gap-2">
            <span className="text-foreground/50">+</span>
            {p}
          </li>
        ))}
      </ul>
      {stats && (
        <span className="mt-4 self-start rounded-full bg-white/55 px-3 py-1 font-mono text-[11px] tracking-wider text-foreground/75 uppercase dark:bg-black/25">
          {stats}
        </span>
      )}
      <span className="mt-auto flex items-center justify-between pt-6 text-sm font-medium">
        Ouvrir
        <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
      </span>
    </Link>
  );
}
