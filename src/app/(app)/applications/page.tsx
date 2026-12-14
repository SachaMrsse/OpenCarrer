import { ExternalLink } from "lucide-react";
import Link from "next/link";
import { eq } from "drizzle-orm";
import { DeleteApplicationButton } from "@/components/applications/delete-button";
import { JobSearch } from "@/components/applications/job-search";
import { STATUS_ORDER, StatusSelect } from "@/components/applications/status-select";
import { ExportLink } from "@/components/crm/export-link";
import { PageHeader } from "@/components/layout/page-header";
import { ActionForm } from "@/components/ui/action-form";
import { EmptyState } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { Tabs } from "@/components/ui/tabs";
import { requireUser } from "@/lib/auth/session";
import { listApplications } from "@/lib/data/applications";
import { db, schema } from "@/lib/db";
import type { Status } from "@/lib/stats/funnel";
import { STATUS_LABELS } from "@/lib/stats/labels";
import { createApplicationAction, importApplicationsAction, setStatusAction } from "./actions";

const COLUMNS: { label: string; statuses: Status[] }[] = [
  { label: "À postuler", statuses: ["discovered", "saved", "to_apply", "preparing"] },
  { label: "Envoyées", statuses: ["applied", "screening"] },
  { label: "Entretiens", statuses: ["interview", "technical_interview", "final_interview", "team_matching"] },
  { label: "Offres", statuses: ["offer", "accepted", "declined"] },
  { label: "Terminées", statuses: ["rejected", "withdrawn", "no_response"] },
];

const fmt = (d: Date | null) => (d ? d.toLocaleDateString("fr-FR", { day: "numeric", month: "short" }) : "—");

export default async function ApplicationsPage({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const user = await requireUser();
  const { view } = await searchParams;
  const kanban = view === "kanban";
  const [apps, [profile]] = await Promise.all([
    listApplications(user.id, "job"),
    db
      .select({ roles: schema.profiles.targetRoles, places: schema.profiles.targetLocations })
      .from(schema.profiles)
      .where(eq(schema.profiles.userId, user.id)),
  ]);
  const defaultQuery = profile
    ? `stage ${profile.roles[0] ?? ""} ${profile.places[0] ?? ""}`.replace(/\s+/g, " ").trim()
    : "";

  return (
    <>
      <PageHeader
        title="Candidatures"
        description="Les candidatures à des offres publiées. Tu fais évoluer chaque statut ; l'historique alimente le dashboard."
        actions={<ExportLink type="all" label="Tout exporter (Excel)" />}
      />
      <div className="mb-8 grid gap-4 lg:grid-cols-3">
        <details className="rounded-lg border border-border p-4" open={apps.length === 0}>
          <summary className="cursor-pointer text-sm font-medium">Chercher des offres (Exa)</summary>
          <div className="mt-4">
            <JobSearch defaultQuery={defaultQuery} />
          </div>
        </details>
        <details className="rounded-lg border border-border p-4">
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
        <details className="rounded-lg border border-border p-4">
          <summary className="cursor-pointer text-sm font-medium">Importer mon fichier de suivi</summary>
          <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
            Excel ou CSV. Colonnes reconnues : Entreprise, Poste, Type (offre ou spontanée), Statut, Date d&apos;envoi,
            Lien, Notes. Les lignes déjà présentes sont ignorées.
          </p>
          <ActionForm action={importApplicationsAction} submit="Importer" pendingLabel="Import…" className="mt-3">
            <input
              type="file"
              name="file"
              accept=".xlsx,.csv"
              required
              aria-label="Fichier de suivi"
              className="block w-full text-xs file:mr-3 file:rounded-md file:border file:border-border file:bg-surface file:px-3 file:py-1.5 file:text-xs"
            />
          </ActionForm>
        </details>
      </div>

      <Tabs
        className="mb-4"
        items={[
          { href: "/applications", label: "Tableau", count: apps.length, active: !kanban },
          { href: "/applications?view=kanban", label: "Kanban", active: kanban },
        ]}
      />

      {apps.length === 0 ? (
        <EmptyState title="Aucune candidature pour l'instant">
          Cherche des offres avec Exa, ajoute-en une, ou importe ton fichier de suivi Excel.
        </EmptyState>
      ) : kanban ? (
        <div className="grid gap-4 overflow-x-auto md:grid-cols-5">
          {COLUMNS.map((col) => {
            const items = apps.filter((a) => col.statuses.includes(a.status));
            return (
              <div key={col.label} className="min-w-48">
                <p className="mb-2 text-xs font-medium text-muted-foreground">
                  {col.label} <span className="tabular-nums">{items.length}</span>
                </p>
                <div className="space-y-2">
                  {items.map((a) => (
                    <div key={a.id} className="space-y-2 rounded-md border border-border bg-surface p-3">
                      <p className="text-sm leading-snug font-medium">{a.title}</p>
                      {a.company && <p className="text-xs text-muted-foreground">{a.company}</p>}
                      <StatusSelect id={a.id} status={a.status} action={setStatusAction} className="w-full" />
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border text-xs text-muted-foreground">
            <tr>
              {["Poste", "Entreprise", "Source", "Envoyée", "Statut", ""].map((h, i) => (
                <th key={i} className="pb-2 pr-4 font-medium">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {apps.map((a) => (
              <tr key={a.id}>
                <td className="py-2.5 pr-4 font-medium">
                  {a.sourceUrl ? (
                    <a
                      href={a.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 hover:underline"
                    >
                      {a.title} <ExternalLink className="size-3 text-muted-foreground" />
                    </a>
                  ) : (
                    a.title
                  )}
                  {a.isDemo && <span className="ml-2 text-xs font-normal text-warning">démo</span>}
                </td>
                <td className="py-2.5 pr-4 text-muted-foreground">
                  {a.companyId ? (
                    <Link href={`/companies/${a.companyId}`} className="hover:underline">
                      {a.company}
                    </Link>
                  ) : (
                    "—"
                  )}
                </td>
                <td className="py-2.5 pr-4 text-muted-foreground">{a.source ?? "—"}</td>
                <td className="py-2.5 pr-4 text-muted-foreground tabular-nums">{fmt(a.appliedAt)}</td>
                <td className="py-2.5 pr-4">
                  <StatusSelect id={a.id} status={a.status} action={setStatusAction} />
                </td>
                <td className="py-2.5 text-right">
                  <DeleteApplicationButton id={a.id} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
