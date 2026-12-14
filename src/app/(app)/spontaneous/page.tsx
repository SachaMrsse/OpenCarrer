import { Check } from "lucide-react";
import Link from "next/link";
import { eq } from "drizzle-orm";
import { ApplicationTable, PipelineBoard, PipelineSummary } from "@/components/applications/pipeline-views";
import { DiscoverPanel } from "@/components/companies/discover-panel";
import { ExportLink } from "@/components/crm/export-link";
import { PageHeader } from "@/components/layout/page-header";
import { EnrichPanel } from "@/components/spontaneous/enrich-panel";
import { ImportList } from "@/components/spontaneous/import-list";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/card";
import { Tabs } from "@/components/ui/tabs";
import { requireUser } from "@/lib/auth/session";
import { listApplications } from "@/lib/data/applications";
import { spontaneousPipeline } from "@/lib/data/companies";
import { db, schema } from "@/lib/db";
import { STATUS_LABELS } from "@/lib/stats/labels";
import { cn } from "@/lib/utils";

function Step({ done, label }: { done: boolean; label: string }) {
  return (
    <span
      className={cn("inline-flex items-center gap-1 text-xs", done ? "text-foreground" : "text-muted-foreground/60")}
    >
      <Check className={cn("size-3", !done && "opacity-0")} />
      {label}
    </span>
  );
}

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
  for (const role of roles.slice(1))
    out.push(`startups looking for ${role} interns${places[0] ? ` in ${places[0]}` : ""}`);
  return out.slice(0, 12);
}

const VIEWS = [
  { id: "prep", label: "À préparer" },
  { id: "table", label: "Tableau" },
  { id: "pipeline", label: "Pipeline" },
] as const;

export default async function SpontaneousPage({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const user = await requireUser();
  const { view: rawView } = await searchParams;
  const view = VIEWS.some((v) => v.id === rawView) ? rawView! : "prep";
  const [[profile], pipeline, apps] = await Promise.all([
    db
      .select({
        targetRoles: schema.profiles.targetRoles,
        targetSectors: schema.profiles.targetSectors,
        targetLocations: schema.profiles.targetLocations,
      })
      .from(schema.profiles)
      .where(eq(schema.profiles.userId, user.id)),
    spontaneousPipeline(user.id),
    listApplications(user.id, "spontaneous"),
  ]);
  const toComplete = pipeline.filter((c) => (!c.domain || c.emails === 0) && !c.tags.includes("enrich-tried")).length;

  return (
    <div>
      <PageHeader
        title="Candidatures spontanées"
        description="Ta liste d'entreprises cibles, les bons décideurs et leur email. Ross prépare le brouillon, tu envoies."
        actions={<ExportLink type="all" label="Exporter (Excel)" />}
      />

      <div className="mb-8 grid gap-4 lg:grid-cols-3">
        <details className="rounded-lg border border-border p-4" open={pipeline.length === 0}>
          <summary className="cursor-pointer text-sm font-medium">1. Importer ma liste (Excel)</summary>
          <div className="mt-4">
            <ImportList />
          </div>
        </details>
        <details className="rounded-lg border border-border p-4" open={pipeline.length > 0 && toComplete > 0}>
          <summary className="cursor-pointer text-sm font-medium">2. Compléter sites et décideurs</summary>
          <div className="mt-4">
            <EnrichPanel pending={toComplete} />
          </div>
        </details>
        <details className="rounded-lg border border-border p-4">
          <summary className="cursor-pointer text-sm font-medium">Découvrir de nouvelles entreprises</summary>
          <div className="mt-4">
            <DiscoverPanel suggestions={suggestions(profile)} />
          </div>
        </details>
      </div>

      <PipelineSummary apps={apps} />
      <Tabs
        items={VIEWS.map((v) => ({
          href: v.id === "prep" ? "/spontaneous" : `/spontaneous?view=${v.id}`,
          label: v.label,
          count: v.id === "prep" ? pipeline.length : v.id === "table" ? apps.length : undefined,
          active: view === v.id,
        }))}
      />

      {view === "prep" &&
        (pipeline.length === 0 ? (
          <EmptyState title="Aucune entreprise suivie">
            Importe ta liste Excel, ou suis une entreprise découverte avec Exa. Chacune passe ensuite par quatre étapes
            : analyse, contacts, email, brouillon.
          </EmptyState>
        ) : (
          <ul className="divide-y divide-border rounded-lg border border-border">
            {pipeline.map((c) => (
              <li key={c.id}>
                <Link
                  href={`/companies/${c.id}`}
                  className="flex flex-wrap items-center gap-x-6 gap-y-1 px-4 py-3 hover:bg-muted/40"
                >
                  <span className="w-52 truncate text-sm font-medium">
                    {c.name}
                    <span className="block truncate text-xs font-normal text-muted-foreground">
                      {c.domain ?? "site à trouver"}
                      {c.location ? ` · ${c.location}` : ""}
                    </span>
                  </span>
                  <span className="flex flex-wrap gap-4">
                    <Step done={c.analyzed} label="Analysée" />
                    <Step
                      done={c.emails > 0}
                      label={c.emails ? `${c.emails} email${c.emails > 1 ? "s" : ""}` : "Contacts"}
                    />
                    <Step done={c.drafts > 0} label="Email rédigé" />
                    <Step done={c.inMailbox} label="Brouillon dans ta boîte" />
                  </span>
                  {c.applicationStatus && (
                    <Badge tone={c.applicationStatus === "preparing" ? "neutral" : "primary"} className="ml-auto">
                      {STATUS_LABELS[c.applicationStatus]}
                    </Badge>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        ))}

      {view !== "prep" &&
        (apps.length === 0 ? (
          <EmptyState title="Aucune candidature spontanée envoyée">
            Une candidature apparaît ici dès que tu crées le brouillon d&apos;une entreprise. Passe-la en « Envoyée »
            quand le mail est parti, puis mets à jour la réponse.
          </EmptyState>
        ) : view === "table" ? (
          <ApplicationTable apps={apps} showContact />
        ) : (
          <PipelineBoard apps={apps} />
        ))}
    </div>
  );
}
