import { eq } from "drizzle-orm";
import { JobSearch } from "@/components/applications/job-search";
import { ApplicationTable, PipelineBoard, PipelineSummary } from "@/components/applications/pipeline-views";
import { ExportLink } from "@/components/crm/export-link";
import { PageHeader } from "@/components/layout/page-header";
import { ActionForm } from "@/components/ui/action-form";
import { EmptyState } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { FileInput } from "@/components/ui/file-input";
import { Tabs } from "@/components/ui/tabs";
import { requireUser } from "@/lib/auth/session";
import { listApplications, sweepNoResponse } from "@/lib/data/applications";
import { db, schema } from "@/lib/db";
import { STATUS_LABELS, STATUS_ORDER } from "@/lib/stats/labels";
import { LANES, laneOf, type LaneId } from "@/lib/stats/pipeline";
import { createApplicationAction, importApplicationsAction } from "./actions";

export default async function ApplicationsPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string; lane?: string }>;
}) {
  const user = await requireUser();
  await sweepNoResponse(user.id);
  const { view, lane: laneParam } = await searchParams;
  const board = view === "pipeline" || view === "kanban";
  const lane = LANES.some((l) => l.id === laneParam) ? (laneParam as LaneId) : null;
  const laneHref = (l: LaneId | null) => {
    const q = new URLSearchParams();
    if (board) q.set("view", "pipeline");
    if (l) q.set("lane", l);
    return `/applications${q.size ? `?${q}` : ""}`;
  };
  const [apps, [profile]] = await Promise.all([
    listApplications(user.id, "job"),
    db
      .select({ roles: schema.profiles.targetRoles, places: schema.profiles.targetLocations })
      .from(schema.profiles)
      .where(eq(schema.profiles.userId, user.id)),
  ]);
  const now = new Date();
  const shown = lane ? apps.filter((a) => laneOf(a.status) === lane) : apps;
  const defaultQuery = profile
    ? `stage ${profile.roles[0] ?? ""} ${profile.places[0] ?? ""}`.replace(/\s+/g, " ").trim()
    : "";

  return (
    <>
      <PageHeader
        eyebrow="Candidatures"
        title="Les offres où tu postules"
        description="Les candidatures à des offres publiées. Tu fais évoluer chaque statut ; l'historique alimente le dashboard."
        actions={<ExportLink type="all" label="Tout exporter (Excel)" />}
      />
      <div className="mb-8 grid gap-4 lg:grid-cols-3">
        <details className="rounded-xl border border-border bg-surface p-4 shadow-paper" open={apps.length === 0}>
          <summary className="cursor-pointer text-sm font-medium">Chercher des offres (Exa)</summary>
          <div className="mt-4">
            <JobSearch defaultQuery={defaultQuery} />
          </div>
        </details>
        <details className="rounded-xl border border-border bg-surface p-4 shadow-paper">
          <summary className="cursor-pointer text-sm font-medium">Ajouter une candidature</summary>
          <ActionForm action={createApplicationAction} submit="Ajouter" className="mt-4" hidden={{ kind: "job" }}>
            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                name="title"
                placeholder="Intitulé du poste"
                aria-label="Intitulé"
                required
                className="sm:col-span-2"
              />
              <Input name="companyName" placeholder="Entreprise" aria-label="Entreprise" />
              <Input name="companyWebsite" placeholder="Site de l'entreprise" aria-label="Site de l'entreprise" />
              <Input name="sourceUrl" placeholder="Lien de l'offre (https://…)" aria-label="Lien de l'offre" />
              <Input name="source" placeholder="Plateforme (LinkedIn, WTTJ…)" aria-label="Plateforme" />
              <Select name="status" defaultValue="saved" aria-label="Statut">
                {STATUS_ORDER.map((s) => (
                  <option key={s} value={s}>
                    {STATUS_LABELS[s]}
                  </option>
                ))}
              </Select>
            </div>
          </ActionForm>
        </details>
        <details className="rounded-xl border border-border bg-surface p-4 shadow-paper">
          <summary className="cursor-pointer text-sm font-medium">Importer mon fichier de suivi</summary>
          <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
            Excel ou CSV. Colonnes reconnues : Entreprise, Poste, Type (offre ou spontanée), Statut, Date d&apos;envoi,
            Lien, Notes. Les lignes déjà présentes sont ignorées.
          </p>
          <ActionForm action={importApplicationsAction} submit="Importer" pendingLabel="Import…" className="mt-3">
            <FileInput name="file" accept=".xlsx,.csv" label="Choisir le fichier" required />
          </ActionForm>
        </details>
      </div>

      <PipelineSummary apps={apps} hrefFor={laneHref} active={lane} />
      <Tabs
        items={[
          {
            href: `/applications${lane ? `?lane=${lane}` : ""}`,
            label: "Tableau",
            count: shown.length,
            active: !board,
          },
          { href: "/applications?view=pipeline", label: "Pipeline", active: board },
        ]}
      />

      {apps.length === 0 ? (
        <EmptyState title="Aucune candidature pour l'instant">
          Cherche des offres avec Exa, ajoute-en une, ou importe ton fichier de suivi Excel.
        </EmptyState>
      ) : board ? (
        <PipelineBoard apps={apps} now={now} />
      ) : shown.length === 0 ? (
        <EmptyState title="Aucune candidature à ce stade" />
      ) : (
        <ApplicationTable apps={shown} />
      )}
    </>
  );
}
