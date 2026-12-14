import { eq } from "drizzle-orm";
import { PipelineBoard, PipelineSummary } from "@/components/applications/pipeline-views";
import { DiscoverPanel } from "@/components/companies/discover-panel";
import { ExportLink } from "@/components/crm/export-link";
import { FolderCard } from "@/components/folder/folder-card";
import { PageHeader } from "@/components/layout/page-header";
import { EnrichPanel } from "@/components/spontaneous/enrich-panel";
import { ImportList } from "@/components/spontaneous/import-list";
import { TargetFilters } from "@/components/spontaneous/target-filters";
import { OutreachQueue } from "@/components/spontaneous/outreach-queue";
import { TargetTable } from "@/components/spontaneous/target-table";
import { EmptyState } from "@/components/ui/card";
import { Tabs } from "@/components/ui/tabs";
import { requireUser } from "@/lib/auth/session";
import { listApplications, sweepNoResponse } from "@/lib/data/applications";
import { isSendable, spontaneousTargets } from "@/lib/data/companies";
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
  await sweepNoResponse(user.id);
  const view = sp.view === "suivi" || sp.view === "envoi" ? sp.view : "cibles";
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
  // Ready to write to: someone with a usable address, nothing sent or drafted yet, not skipped.
  const sendable = shown.filter(isSendable).map((t) => ({
    companyId: t.id,
    name: t.name,
    tier: t.tier,
    priority: t.priority,
    contactId: t.contact!.id,
    fullName: t.contact!.fullName,
    title: t.contact!.title,
    email: t.contact!.email!,
    emailStatus: t.contact!.emailStatus,
    linkedinUrl: t.contact!.linkedinUrl,
  }));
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
        description="Une ligne par entreprise : le bon décideur, son mail, son LinkedIn et la date de relance. CarIn prépare le brouillon, tu envoies."
        actions={<ExportLink type="all" label="Exporter (Excel)" />}
      />

      <Tabs
        items={[
          { href: "/spontaneous", label: "1 · Cibles", count: targets.length, active: view === "cibles" },
          { href: "/spontaneous?view=envoi", label: "2 · À envoyer", count: sendable.length, active: view === "envoi" },
          {
            href: "/spontaneous?view=suivi",
            label: toFollowUp ? `3 · Suivi · ${toFollowUp} à relancer` : "3 · Suivi",
            count: apps.length,
            active: view === "suivi",
          },
        ]}
      />

      {view === "cibles" && (
        <>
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
                      stats={`${mine.length} · ${withMail} mails · ${sent} envoyées`}
                      cta={sp.tier === t.id ? "Tout afficher" : "Filtrer"}
                    />
                  );
                })}
              </div>
            </section>
          )}

          <div className="mb-6">
            <ImportList />
          </div>
          <div className="mb-10 grid gap-4 lg:grid-cols-2">
            <section className="rounded-xl border border-border bg-surface p-5 shadow-paper">
              <p className="eyebrow">01 · Trouver les décideurs</p>
              <div className="mt-3">
                <EnrichPanel queues={queues} hunter={Boolean(hunter)} />
              </div>
            </section>
            <section className="rounded-xl border border-border bg-surface p-5 shadow-paper">
              <p className="eyebrow">02 · Découvrir d&apos;autres entreprises</p>
              <div className="mt-3">
                <DiscoverPanel suggestions={suggestions(profile)} />
              </div>
            </section>
          </div>
        </>
      )}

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

      {view === "envoi" && (
        <>
          <TargetFilters
            shown={shown.length}
            total={targets.length}
            options={{
              tiers: TIERS.map((t) => ({ id: t.id, label: t.label })),
              countries: uniq(targets.map((t) => t.country)),
              targets: uniq(targets.map((t) => t.target)),
              priorities: uniq(targets.map((t) => t.priority)),
            }}
          />
          <OutreachQueue items={sendable} />
        </>
      )}

      {view === "suivi" && (
        <>
          <PipelineSummary apps={apps} />
          {apps.length === 0 ? (
            <EmptyState title="Aucune candidature spontanée envoyée">
              Une candidature apparaît ici dès que tu crées le brouillon d&apos;une entreprise. Passe-la en « Envoyée »
              quand le mail est parti : CarIn calcule la relance à J+7.
            </EmptyState>
          ) : (
            <PipelineBoard apps={apps} now={now} />
          )}
        </>
      )}
    </div>
  );
}
