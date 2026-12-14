import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { JobSearch } from "@/components/applications/job-search";
import { ApplicationTable } from "@/components/applications/pipeline-views";
import { DiscoverPanel } from "@/components/companies/discover-panel";
import { Card, EmptyState } from "@/components/ui/card";
import { requireUser } from "@/lib/auth/session";
import { listApplications } from "@/lib/data/applications";
import { db, schema } from "@/lib/db";
import { coverText, matchesTrack, slugify } from "@/lib/explore/tracks";

export default async function TrackPage({ params }: { params: Promise<{ track: string }> }) {
  const user = await requireUser();
  const { track } = await params;
  const [[profile], jobs] = await Promise.all([
    db
      .select({
        roles: schema.profiles.targetRoles,
        places: schema.profiles.targetLocations,
        sectors: schema.profiles.targetSectors,
      })
      .from(schema.profiles)
      .where(eq(schema.profiles.userId, user.id)),
    listApplications(user.id, "job"),
  ]);
  const roles = profile?.roles ?? [];
  const index = roles.findIndex((r) => slugify(r) === track);
  if (index < 0) notFound();
  const role = roles[index];
  const places = profile?.places ?? [];
  const sectors = profile?.sectors ?? [];
  const tone = (index % 6) + 1;
  const offers = jobs.filter((j) => matchesTrack(j.title, role));
  const companyIdeas = (places.length ? places : [""]).flatMap((p) =>
    (sectors.length ? sectors.slice(0, 3) : ["startups"]).map((s) =>
      `${s} companies hiring ${coverText(role)} interns${p ? ` in ${p}` : ""}`.trim(),
    ),
  );

  return (
    <div>
      <Link
        href="/explore"
        className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-3.5" /> Explorer
      </Link>
      <header className="mb-10 rounded-2xl px-8 py-10" style={{ background: `var(--track-${tone}-bg)` }}>
        <p className="eyebrow text-foreground/60">Parcours</p>
        <h1 className="mt-2 text-4xl font-semibold tracking-tight">{role}</h1>
        <p className="mt-3 max-w-xl text-sm text-foreground/70">
          Cherche les offres publiées, garde celles qui te parlent, puis repère les entreprises qui recrutent ce profil
          pour leur écrire directement.
        </p>
        <p className="mt-5 font-mono text-[11px] tracking-wider text-foreground/70 uppercase">
          {offers.length} offres gardées · {places.join(" · ") || "lieux à définir dans ton profil"}
        </p>
      </header>

      <div className="mb-12 grid gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <p className="eyebrow">01 · Offres publiées</p>
          <h2 className="mt-1 mb-4 text-base font-semibold">Chercher avec Exa</h2>
          <JobSearch defaultQuery={`stage ${coverText(role)} ${places[0] ?? ""}`.trim()} />
        </Card>
        <Card className="p-5">
          <p className="eyebrow">02 · Candidature spontanée</p>
          <h2 className="mt-1 mb-4 text-base font-semibold">Entreprises qui recrutent ce profil</h2>
          <DiscoverPanel suggestions={companyIdeas.slice(0, 6)} />
        </Card>
      </div>

      <p className="eyebrow">03 · Tes offres</p>
      <h2 className="mt-1 mb-4 text-xl font-semibold tracking-tight">Gardées pour ce parcours</h2>
      {offers.length === 0 ? (
        <EmptyState title="Aucune offre gardée">
          Lance une recherche ci-dessus et ajoute les offres qui te correspondent : elles apparaissent ici et dans
          Candidatures.
        </EmptyState>
      ) : (
        <ApplicationTable apps={offers} />
      )}
    </div>
  );
}
