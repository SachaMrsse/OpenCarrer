import { ArrowRight, ExternalLink } from "lucide-react";
import Link from "next/link";
import { FolderCard } from "@/components/explore/folder-card";
import { LivePill } from "@/components/explore/live-pill";
import { Monogram } from "@/components/explore/monogram";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/card";
import { requireUser } from "@/lib/auth/session";
import { listApplications } from "@/lib/data/applications";
import { exploreData } from "@/lib/data/explore";
import { pipelineCounts } from "@/lib/stats/pipeline";
import { cn } from "@/lib/utils";

const day = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short" });
const pct = (x: number | null) => (x === null ? "—" : `${Math.round(x * 100)} %`);

export default async function ExplorePage() {
  const user = await requireUser();
  const [d, jobs, spont] = await Promise.all([
    exploreData(user.id),
    listApplications(user.id, "job"),
    listApplications(user.id, "spontaneous"),
  ]);
  const counts = pipelineCounts([...jobs, ...spont]);
  const lead = d.roles[0] ?? "candidat";
  const latest = d.brief[0];

  return (
    <div className="-mt-2">
      {/* Hero */}
      <section className="relative overflow-hidden pt-10 pb-16 text-center">
        {latest && (
          <div className="pointer-events-none absolute top-14 -left-4 hidden w-60 -rotate-6 rounded-xl border border-border bg-surface p-4 text-left shadow-lg xl:block">
            <p className="eyebrow">Dernière offre</p>
            <p className="mt-2 text-base leading-snug font-semibold tracking-tight">{latest.title}</p>
            <p className="mt-1 text-xs text-muted-foreground">
              {latest.company ?? latest.source ?? "Source inconnue"} · {day.format(latest.createdAt)}
            </p>
          </div>
        )}
        {counts.sent > 0 && (
          <div className="pointer-events-none absolute top-24 -right-4 hidden w-56 rotate-3 rounded-xl bg-foreground p-4 text-left text-background shadow-xl xl:block">
            <p className="font-mono text-[10px] tracking-[0.18em] text-background/60 uppercase">Taux de réponse</p>
            <p className="mt-1 text-3xl font-semibold tracking-tight tabular-nums">{pct(counts.responseRate)}</p>
            <p className="mt-1 text-xs text-background/70">
              {counts.waiting} en attente · {counts.answered} réponses
            </p>
          </div>
        )}

        <LivePill>
          {d.newThisWeek > 0
            ? `${d.newThisWeek} offre${d.newThisWeek > 1 ? "s" : ""} ajoutée${d.newThisWeek > 1 ? "s" : ""} cette semaine`
            : "Lance ta recherche de la semaine"}
        </LivePill>
        <h1 className="mx-auto mt-6 max-w-3xl text-5xl leading-[1.02] font-semibold tracking-tight sm:text-6xl">
          Tout ce qu&apos;un {lead} doit viser.{" "}
          <span className="font-mono font-normal tracking-tighter">Cartographié.</span>
        </h1>
        <p className="mx-auto mt-6 max-w-xl text-base leading-relaxed text-muted-foreground">
          Les offres publiées, les entreprises qui recrutent ton profil et les personnes à qui écrire, rangées par
          parcours{d.places.length > 0 ? ` à ${d.places.join(", ")}` : ""}.
        </p>
        <div className="mt-8 flex items-center justify-center gap-5">
          <Link
            href={d.tracks[0] ? `/explore/${d.tracks[0].slug}` : "/profile"}
            className={cn(buttonVariants({ variant: "ink" }), "h-11 px-5")}
          >
            {d.tracks[0] ? "Chercher les offres du jour" : "Choisir mes postes visés"}
            <ArrowRight className="size-4" />
          </Link>
          <Link
            href="/applications"
            className="text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground"
          >
            Mes candidatures
          </Link>
        </div>
      </section>

      {/* Followed companies */}
      {d.followed.length > 0 && (
        <section className="mb-16 overflow-hidden border-y border-border py-6" aria-label="Entreprises suivies">
          <p className="eyebrow mb-5 text-center">Entreprises que tu suis</p>
          <div className="relative [mask-image:linear-gradient(90deg,transparent,black_8%,black_92%,transparent)]">
            <ul className="flex w-max animate-marquee gap-10 hover:[animation-play-state:paused]">
              {[...d.followed, ...d.followed].map((c, i) => (
                <li key={`${c.id}-${i}`} aria-hidden={i >= d.followed.length}>
                  <Link
                    href={`/companies/${c.id}`}
                    className="flex items-center gap-2 text-sm whitespace-nowrap hover:underline"
                  >
                    <Monogram name={c.name} />
                    {c.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* Tracks */}
      <section className="mb-16">
        <p className="eyebrow">Choisis ton parcours</p>
        <h2 className="mt-2 mb-8 text-2xl font-semibold tracking-tight">Par où commencer</h2>
        {d.tracks.length === 0 ? (
          <EmptyState
            title="Aucun poste visé"
            action={
              <Link href="/profile" className={buttonVariants({ size: "sm" })}>
                Remplir mon profil
              </Link>
            }
          >
            Ajoute tes postes visés dans ton profil : chacun devient un parcours avec ses offres et ses entreprises.
          </EmptyState>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {d.tracks.map((t) => (
              <FolderCard
                key={t.slug}
                href={`/explore/${t.slug}`}
                title={t.role}
                cover={t.cover}
                tone={t.tone}
                status={
                  t.fresh > 0
                    ? `${t.fresh} nouvelle${t.fresh > 1 ? "s" : ""}`
                    : t.offers === 0
                      ? "À explorer"
                      : undefined
                }
                points={[
                  `Offres publiées${d.places[0] ? ` à ${d.places.slice(0, 2).join(" et ")}` : ""}`,
                  "Entreprises qui recrutent ce profil",
                  "Décideurs à qui écrire",
                ]}
                stats={t.offers > 0 ? `${t.offers} offres · ${t.sent} envoyées` : undefined}
              />
            ))}
          </div>
        )}
      </section>

      {/* Brief */}
      <section className="mb-8">
        <p className="eyebrow">Le brief</p>
        <h2 className="mt-2 mb-6 text-2xl font-semibold tracking-tight">Offres à regarder</h2>
        {d.brief.length === 0 ? (
          <EmptyState title="Rien à regarder pour l'instant">
            Ouvre un parcours et lance une recherche : les offres que tu gardes arrivent ici.
          </EmptyState>
        ) : (
          <ul className="divide-y divide-border rounded-xl border border-border bg-surface">
            {d.brief.map((o) => (
              <li key={o.id} className="flex items-center gap-4 px-5 py-4">
                <Monogram name={o.company ?? o.title} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{o.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {o.company ?? o.source ?? "—"} · ajoutée le {day.format(o.createdAt)}
                  </p>
                </div>
                {o.sourceUrl && (
                  <a
                    href={o.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
                  >
                    Voir <ExternalLink className="size-3" />
                  </a>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
