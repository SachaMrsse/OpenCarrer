import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

/** The first thing on the dashboard: what to do now, each one a link to where it is done. */
export function Today({
  a,
}: {
  a: { talks: number; offers: number; followUps: number; readyToSend: number; toApply: number };
}) {
  const items = [
    {
      n: a.talks + a.offers,
      label: a.offers ? `En discussion, dont ${a.offers} offre${a.offers > 1 ? "s" : ""}` : "Entretiens en cours",
      hint: "Prépare les prochains échanges",
      href: "/applications?lane=talks",
      tone: "bg-primary",
    },
    {
      n: a.followUps,
      label: "Relances à faire",
      hint: "Spontanées sans réponse depuis 7 jours",
      href: "/spontaneous?view=suivi",
      tone: "bg-warning",
    },
    {
      n: a.readyToSend,
      label: "Mails prêts à partir",
      hint: "Décideur et adresse trouvés",
      href: "/spontaneous?view=envoi",
      tone: "bg-success",
    },
    {
      n: a.toApply,
      label: "Offres à postuler",
      hint: "Gardées, pas encore envoyées",
      href: "/applications?lane=todo",
      tone: "bg-neutral/60",
    },
  ];
  return (
    <section aria-label="Aujourd'hui" className="mb-10">
      <p className="eyebrow mb-3">Aujourd&apos;hui</p>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((i) => (
          <Link
            key={i.label}
            href={i.href}
            className={cn(
              "group rounded-xl border border-border bg-surface p-4 shadow-paper transition-colors hover:border-foreground/30",
              i.n === 0 && "opacity-60",
            )}
          >
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-sm font-medium">
                <span className={cn("size-1.5 rounded-full", i.tone)} />
                {i.label}
              </span>
              <ArrowRight className="size-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
            </div>
            <p className="mt-2 font-serif text-4xl leading-none tabular-nums">{i.n}</p>
            <p className="mt-1.5 text-xs text-muted-foreground">{i.hint}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}
