import { Check } from "lucide-react";
import Link from "next/link";
import { eq } from "drizzle-orm";
import { DiscoverPanel } from "@/components/companies/discover-panel";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { requireUser } from "@/lib/auth/session";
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

export default async function SpontaneousPage() {
  const user = await requireUser();
  const [[profile], pipeline] = await Promise.all([
    db
      .select({
        targetRoles: schema.profiles.targetRoles,
        targetSectors: schema.profiles.targetSectors,
        targetLocations: schema.profiles.targetLocations,
      })
      .from(schema.profiles)
      .where(eq(schema.profiles.userId, user.id)),
    spontaneousPipeline(user.id),
  ]);

  return (
    <div className="max-w-4xl">
      <PageHeader
        title="Candidatures spontanées"
        description="Trouve des entreprises, les bonnes personnes et une vraie raison de leur écrire. Career OS prépare, tu envoies."
      />
      <section className="mb-10">
        <h2 className="mb-3 text-sm font-medium">Découvrir des entreprises</h2>
        <DiscoverPanel suggestions={suggestions(profile)} />
      </section>
      <section>
        <h2 className="mb-3 text-sm font-medium">En cours ({pipeline.length})</h2>
        {pipeline.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border p-6 text-sm text-muted-foreground">
            Suis une entreprise découverte ci-dessus (ou une de ta liste{" "}
            <Link href="/companies?view=all" className="underline">
              Entreprises
            </Link>
            ) pour démarrer : analyse, contacts, email, brouillon.
          </p>
        ) : (
          <ul className="divide-y divide-border border-y border-border">
            {pipeline.map((c) => (
              <li key={c.id}>
                <Link
                  href={`/companies/${c.id}`}
                  className="flex flex-wrap items-center gap-x-6 gap-y-1 py-3 hover:bg-muted/40"
                >
                  <span className="w-48 truncate text-sm font-medium">{c.name}</span>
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
        )}
      </section>
    </div>
  );
}
