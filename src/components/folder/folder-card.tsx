import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

// Cover textures, one per tone: a paper folder printed differently each time.
const TEXTURES = [
  "radial-gradient(circle at 30% 20%, rgba(255,255,255,.35) 0 18%, transparent 19%), radial-gradient(circle at 75% 70%, rgba(0,0,0,.12) 0 22%, transparent 23%)",
  "repeating-linear-gradient(90deg, rgba(255,255,255,.28) 0 1px, transparent 1px 14px), repeating-linear-gradient(0deg, rgba(255,255,255,.18) 0 1px, transparent 1px 14px)",
  "repeating-radial-gradient(circle at 70% 80%, rgba(255,255,255,.35) 0 2px, transparent 2px 12px)",
  "repeating-linear-gradient(135deg, rgba(255,255,255,.35) 0 1px, transparent 1px 9px)",
  "repeating-radial-gradient(circle at 20% 30%, transparent 0 10px, rgba(255,255,255,.25) 10px 11px)",
  "linear-gradient(160deg, rgba(255,255,255,.35), transparent 60%), repeating-linear-gradient(45deg, rgba(0,0,0,.08) 0 2px, transparent 2px 6px)",
];

/** A category as a paper folder (fanout-style card). Colors come from the --track-N tokens. */
export function FolderCard({
  href,
  title,
  cover,
  tone,
  points,
  stats,
  status,
  active,
  cta = "Ouvrir",
}: {
  href: string;
  title: string;
  /** Words printed on the cover. */
  cover: string;
  tone: number;
  points: string[];
  stats?: React.ReactNode;
  status?: string;
  active?: boolean;
  cta?: string;
}) {
  const t = (tone % 6) + 1;
  const mono = t % 2 === 0;
  return (
    <Link
      href={href}
      aria-current={active ? "true" : undefined}
      className={cn(
        "group flex flex-col rounded-2xl p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md",
        active ? "shadow-md ring-2 ring-foreground/80" : "ring-1 ring-black/5",
      )}
      style={{ background: `var(--track-${t}-bg)` }}
    >
      <div className="relative mb-5 mr-5 aspect-[5/4]">
        {/* folder tab */}
        <div
          className="absolute top-5 -right-3 h-2/5 w-5 rounded-r-lg brightness-90"
          style={{ background: `var(--track-${t}-ink)` }}
        />
        <div
          className="relative flex h-full flex-col justify-between overflow-hidden rounded-lg p-4 shadow-sm ring-1 ring-black/10"
          style={{ background: `var(--track-${t}-ink)`, backgroundImage: TEXTURES[t - 1] }}
        >
          <span className="self-end font-mono text-[10px] tracking-widest text-white/85">ross</span>
          <p
            className={cn(
              "text-white drop-shadow-sm",
              mono
                ? "font-mono text-lg leading-tight tracking-wide uppercase"
                : "text-[1.7rem] leading-[0.95] font-semibold tracking-tight",
            )}
          >
            {cover}
          </p>
        </div>
      </div>
      {status && (
        <span className="mb-2 self-start rounded bg-white/65 px-2 py-0.5 font-mono text-[10px] tracking-widest text-foreground/70 uppercase dark:bg-black/30">
          {status}
        </span>
      )}
      <h3 className="text-lg font-semibold tracking-tight">{title}</h3>
      <ul className="mt-2 space-y-1 text-sm text-foreground/75">
        {points.map((p) => (
          <li key={p} className="flex gap-2">
            <span className="text-foreground/45">+</span>
            {p}
          </li>
        ))}
      </ul>
      {stats && (
        <span className="mt-4 self-start rounded-full bg-white/60 px-3 py-1 font-mono text-[11px] tracking-wider text-foreground/75 uppercase dark:bg-black/25">
          {stats}
        </span>
      )}
      <span className="mt-auto flex items-center justify-between pt-5 text-sm font-medium">
        {cta}
        <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
      </span>
    </Link>
  );
}
