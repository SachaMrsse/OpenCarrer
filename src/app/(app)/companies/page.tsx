import Link from "next/link";
import { FollowButton } from "@/components/companies/follow-button";
import { ContactsTabs } from "@/components/crm/contacts-tabs";
import { ExportLink } from "@/components/crm/export-link";
import { SearchBox } from "@/components/crm/search-box";
import { PageHeader } from "@/components/layout/page-header";
import { ActionForm } from "@/components/ui/action-form";
import { Input } from "@/components/ui/input";
import { requireUser } from "@/lib/auth/session";
import { listCompanies } from "@/lib/data/crm";
import { cn } from "@/lib/utils";
import { addCompanyAction } from "./actions";

export default async function CompaniesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; view?: string }>;
}) {
  const user = await requireUser();
  const { q, view } = await searchParams;
  const all = view === "all";
  const companies = await listCompanies(user.id, q, !all);
  const tab = (active: boolean) =>
    cn(
      "border-b pb-1 text-xs",
      active
        ? "border-primary font-medium text-foreground"
        : "border-transparent text-muted-foreground hover:text-foreground",
    );

  return (
    <>
      <PageHeader
        eyebrow="Contacts · Entreprises"
        title="Les entreprises que tu suis"
        description="Les entreprises que tu suis et que tu apprécies. Une entreprise n'existe qu'une fois (dédoublonnage par domaine)."
        actions={
          <>
            <SearchBox defaultValue={q} placeholder="Nom, domaine, secteur" />
            <ExportLink type="companies" />
          </>
        }
      />
      <ContactsTabs active="companies" />
      <details className="mb-6 rounded-lg border border-border p-4">
        <summary className="cursor-pointer text-sm font-medium">Ajouter une entreprise</summary>
        <ActionForm action={addCompanyAction} submit="Ajouter et suivre" pendingLabel="Ajout…" className="mt-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Input name="name" placeholder="Nom" aria-label="Nom" required />
            <Input name="website" placeholder="Site web (ex. mistral.ai)" aria-label="Site web" />
          </div>
        </ActionForm>
      </details>
      <div className="mb-4 flex gap-4">
        <Link href={{ pathname: "/companies", query: q ? { q } : {} }} className={tab(!all)}>
          Suivies
        </Link>
        <Link href={{ pathname: "/companies", query: { view: "all", ...(q ? { q } : {}) } }} className={tab(all)}>
          Toutes
        </Link>
      </div>
      {companies.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border p-8">
          <p className="text-sm font-medium">
            {q
              ? "Aucune entreprise ne correspond."
              : all
                ? "Aucune entreprise pour l'instant"
                : "Tu ne suis encore aucune entreprise"}
          </p>
          <p className="mt-1 max-w-md text-sm text-muted-foreground">
            Découvre-en dans{" "}
            <Link href="/spontaneous" className="underline">
              Spontanées
            </Link>
            , ajoute-les ci-dessus, ou importe tes contacts. Clique sur l&apos;étoile pour suivre une entreprise.
          </p>
        </div>
      ) : (
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border text-xs text-muted-foreground">
            <tr>
              {["", "Entreprise", "Domaine", "Secteur", "Contacts", "Candidatures"].map((h, i) => (
                <th key={i} className="pb-2 pr-4 font-medium">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {companies.map((c) => (
              <tr key={c.id} className="hover:bg-muted/40">
                <td className="w-8 py-2.5 pr-2">
                  <FollowButton id={c.id} following={c.isFavorite} />
                </td>
                <td className="py-2.5 pr-4 font-medium">
                  <Link href={`/companies/${c.id}`} className="hover:underline">
                    {c.name}
                  </Link>
                  {c.isDemo && <span className="ml-2 text-xs font-normal text-warning">démo</span>}
                </td>
                <td className="py-2.5 pr-4 text-muted-foreground">{c.domain ?? "—"}</td>
                <td className="py-2.5 pr-4 text-muted-foreground">{c.sector ?? "—"}</td>
                <td className="py-2.5 pr-4 tabular-nums">{c.contacts}</td>
                <td className="py-2.5 tabular-nums">{c.applications}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
