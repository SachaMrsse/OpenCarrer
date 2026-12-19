import Link from "next/link";
import { EmailStatus } from "@/components/crm/email-status";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/ui/card";
import { requireUser } from "@/lib/auth/session";
import { searchEverything } from "@/lib/data/search";
import { STATUS_LABELS } from "@/lib/stats/labels";

function Group({ title, count, children }: { title: string; count: number; children: React.ReactNode }) {
  if (count === 0) return null;
  return (
    <section className="mb-8">
      <h2 className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {title} <span className="tabular-nums">· {count}</span>
      </h2>
      <ul className="divide-y divide-dotted divide-border rounded-2xl ring-1 ring-border/60 bg-surface">{children}</ul>
    </section>
  );
}

const row = "flex items-center justify-between gap-4 px-4 py-2.5 text-sm hover:bg-muted/40";

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const user = await requireUser();
  const q = (await searchParams).q?.trim() ?? "";
  const res = q ? await searchEverything(user.id, q) : null;
  const total = res ? res.people.length + res.orgs.length + res.apps.length : 0;

  return (
    <>
      <PageHeader
        eyebrow="Recherche"
        title={q ? `« ${q} »` : "Recherche"}
        description={
          q
            ? `${total} résultat${total > 1 ? "s" : ""} dans tes contacts, entreprises et candidatures.`
            : "Tape un nom, une entreprise ou un poste dans la barre de recherche (⌘K)."
        }
      />
      {res && total === 0 && (
        <EmptyState title="Rien ne correspond">
          Tu peux chercher de nouvelles entreprises dans{" "}
          <Link href="/spontaneous" className="underline">
            Spontanées
          </Link>
          .
        </EmptyState>
      )}
      {res && (
        <>
          <Group title="Candidatures" count={res.apps.length}>
            {res.apps.map((a) => (
              <li key={a.id}>
                <Link
                  href={a.kind === "job" ? "/applications" : a.companyId ? `/companies/${a.companyId}` : "/spontaneous"}
                  className={row}
                >
                  <span>
                    <span className="font-medium">{a.title}</span>
                    {a.company && <span className="text-muted-foreground"> · {a.company}</span>}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {a.kind === "job" ? "Offre" : "Spontanée"} · {STATUS_LABELS[a.status]}
                  </span>
                </Link>
              </li>
            ))}
          </Group>
          <Group title="Personnes" count={res.people.length}>
            {res.people.map((c) => (
              <li key={c.id}>
                <Link
                  href={c.companyId ? `/companies/${c.companyId}` : `/contacts?q=${encodeURIComponent(c.fullName)}`}
                  className={row}
                >
                  <span>
                    <span className="font-medium">{c.fullName}</span>
                    <span className="text-muted-foreground">
                      {c.title ? ` · ${c.title}` : ""}
                      {c.company ? ` · ${c.company}` : ""}
                    </span>
                  </span>
                  <EmailStatus status={c.emailStatus} />
                </Link>
              </li>
            ))}
          </Group>
          <Group title="Entreprises" count={res.orgs.length}>
            {res.orgs.map((c) => (
              <li key={c.id}>
                <Link href={`/companies/${c.id}`} className={row}>
                  <span>
                    <span className="font-medium">{c.name}</span>
                    {c.domain && <span className="text-muted-foreground"> · {c.domain}</span>}
                  </span>
                  <span className="text-xs tabular-nums text-muted-foreground">
                    {c.contacts} contact{c.contacts > 1 ? "s" : ""}
                  </span>
                </Link>
              </li>
            ))}
          </Group>
        </>
      )}
    </>
  );
}
