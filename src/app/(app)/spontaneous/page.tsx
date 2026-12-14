import { eq } from "drizzle-orm";
import { PipelineBoard, PipelineSummary } from "@/components/applications/pipeline-views";
import { DiscoverPanel } from "@/components/companies/discover-panel";
import { ExportLink } from "@/components/crm/export-link";
import { FolderCard } from "@/components/folder/folder-card";
import { PageHeader } from "@/components/layout/page-header";
import { EnrichPanel } from "@/components/spontaneous/enrich-panel";
import { ImportList } from "@/components/spontaneous/import-list";
import { TargetFilters } from "@/components/spontaneous/target-filters";
import { TargetTable } from "@/components/spontaneous/target-table";
import { EmptyState } from "@/components/ui/card";
import { Tabs } from "@/components/ui/tabs";
import { requireUser } from "@/lib/auth/session";
import { listApplications } from "@/lib/data/applications";
import { spontaneousTargets } from "@/lib/data/companies";
import { db, schema } from "@/lib/db";
import { ready } from "@/lib/outreach/enrich";
import { matchesFilters, type TargetFilters as Filters } from "@/lib/outreach/targets";
import { SKIP_CONTACT_SEARCH, TIERS, type TierId } from "@/lib/outreach/tiers";

/** Search ideas built from the profile: roles x sectors x destinations. */
function suggestions(p: { targetRoles: string[]; targetSectors: string[]; targetLocations: string[] } | undefined) {
  if (!p) return [];
  const roles = p.targetRoles.length ? p.targetRoles : [""];
  const places = p.targetLocations.length ? p.targetLocations : [""];
  const sectors = p.targetSectors.length ? p.targetSectors : ["startups"];
  const out: string[] = [];
  for (const place of places)
    for (const sector of sectors)
      out.push(
        `${sector} companies hiring interns in ${roles[0]}${place ? ` in ${place}` : ""}`.replace(/\s+/g, " ").trim(),
      );
  return out.slice(0, 12);
}

const uniq = (xs: (string | null)[]) => [...new Set(xs.filter((x): x is string => Boolean(x)))].sort();

type Search = Filters & { view?: string };

export default async function SpontaneousPage({ searchParams }: { searchParams: Promise<Search> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const view = sp.view === "suivi" ? "suivi" : "cibles";
  const [[profile], targets, apps, hunter] = await Promise.all([
    db
      .select({
        targetRoles: schema.profiles.targetRoles,
        targetSectors: schema.profiles.targetSectors,
        targetLocations: schema.profiles.targetLocations,
      })
      .from(schema.profiles)
      .where(eq(schema.profiles.userId, user.id)),
    spontaneousTargets(user.id),
    listApplications(user.id, "spontaneous"),
    ready(user.id, "hunter"),
  ]);

  const filters: Filters = {
    tier: sp.tier,
    country: sp.country,
    target: sp.target,
    priority: sp.priority,
    mail: sp.mail === "with" || sp.mail === "without" ? sp.mail : undefined,
    q: sp.q,
  };
  const shown = targets.filter((t) => matchesFilters(t, filters));
  const tierHref = (id: string) => {
    const next = new URLSearchParams(Object.entries(sp).filter(([, v]) => typeof v === "string") as [string, string][]);
    if (sp.tier === id) next.delete("tier");
    else next.set("tier", id);
    return `/spontaneous?${next.toString()}`;
  };
  const queues = TIERS.map((t) => ({
    tier: t.id,
    label: t.label,
    skippedByDefault: SKIP_CONTACT_SEARCH.includes(t.id as TierId),
    count: targets.filter((x) => x.tier === t.id && x.emails === 0 && !x.tags.includes("enrich-tried")).length,
  }));
  const now = new Date();
  const toFollowUp = targets.filter((t) => t.followUp && t.followUp <= now).length;

  return (
    <div>
      <PageHeader
        eyebrow="Candidatures spontanées"
        title="Tes entreprises cibles"
        description="Une ligne par entreprise : le bon décideur, son mail, son LinkedIn et la date de relance. Ross prépare le brouillon, tu envoies."
        actions={<ExportLink type="all" label="Exporter (Excel)" />}
      />

      {targets.length > 0 && (
        <section className="mb-10" aria-label="Catégories">
          <p className="eyebrow mb-4">Choisis ta catégorie</p>
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {TIERS.map((t, i) => {
              const mine = targets.filter((x) => x.tier === t.id);
              const withMail = mine.filter((x) => x.emails > 0).length;
              const sent = mine.filter((x) => x.application && x.application.status !== "preparing").length;
              return (
                <FolderCard
                  key={t.id}
                  href={tierHref(t.id)}
                  active={sp.tier === t.id}
                  title={t.label}
                  cover={t.cover}
                  tone={i}
                  points={[t.hint]}
                  status={sp.tier === t.id ? "Filtre actif" : undefined}
                  stats={`${mine.length} entreprises · ${withMail} mails · ${sent} envoyées`}
                  cta={sp.tier === t.id ? "Tout afficher" : "Filtrer"}
                />
              );
            })}
          </div>
        </section>
      )}

      <div className="mb-10 grid gap-4 lg:grid-cols-3">
        <details className="rounded-xl border border-border bg-surface p-4" open={targets.length === 0}>
          <summary className="cursor-pointer text-sm font-medium">
            <span className="eyebrow mr-2">01</span>Importer ma liste (Excel)
          </summary>
          <div className="mt-4">
            <ImportList />
          </div>
        </details>
        <details className="rounded-xl border border-border bg-surface p-4" open={targets.length > 0}>
          <summary className="cursor-pointer text-sm font-medium">
            <span className="eyebrow mr-2">02</span>Trouver les décideurs
          </summary>
          <div className="mt-4">
            <EnrichPanel queues={queues} hunter={Boolean(hunter)} />
          </div>
        </details>
        <details className="rounded-xl border border-border bg-surface p-4">
          <summary className="cursor-pointer text-sm font-medium">
            <span className="eyebrow mr-2">03</span>Découvrir d&apos;autres entreprises
          </summary>
          <div className="mt-4">
            <DiscoverPanel suggestions={suggestions(profile)} />
          </div>
        </details>
      </div>

      <Tabs
        items={[
          { href: "/spontaneous", label: "Cibles", count: targets.length, active: view === "cibles" },
          {
            href: "/spontaneous?view=suivi",
            label: toFollowUp ? `Suivi · ${toFollowUp} à relancer` : "Suivi",
            count: apps.length,
            active: view === "suivi",
          },
        ]}
      />

      {view === "cibles" &&
        (targets.length === 0 ? (
          <EmptyState title="Aucune entreprise cible">
            Importe ta liste Excel : chaque onglet (émergentes, reconnues, très connues, tech et labs) devient une
            catégorie, et les décideurs déjà trouvés arrivent dans Contacts.
          </EmptyState>
        ) : (
          <>
            <TargetFilters
              shown={shown.length}
              total={targets.length}
              options={{
                tiers: [
                  ...TIERS.map((t) => ({ id: t.id, label: t.label })),
                  ...(targets.some((t) => !t.tier) ? [{ id: "none", label: "Sans catégorie" }] : []),
                ],
                countries: uniq(targets.map((t) => t.country)),
                targets: uniq(targets.map((t) => t.target)),
                priorities: uniq(targets.map((t) => t.priority)),
              }}
            />
            {shown.length === 0 ? (
              <EmptyState title="Aucune entreprise avec ces filtres" />
            ) : (
              <TargetTable rows={shown} now={now} />
            )}
          </>
        ))}

      {view === "suivi" && (
        <>
          <PipelineSummary apps={apps} />
          {apps.length === 0 ? (
            <EmptyState title="Aucune candidature spontanée envoyée">
              Une candidature apparaît ici dès que tu crées le brouillon d&apos;une entreprise. Passe-la en « Envoyée »
              quand le mail est parti : Ross calcule la relance à J+7.
            </EmptyState>
          ) : (
            <PipelineBoard apps={apps} />
          )}
        </>
      )}
    </div>
  );
}
