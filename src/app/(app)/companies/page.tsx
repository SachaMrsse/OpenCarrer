import Link from "next/link";
import { SearchBox } from "@/components/crm/search-box";
import { PageHeader } from "@/components/layout/page-header";
import { buttonVariants } from "@/components/ui/button";
import { requireUser } from "@/lib/auth/session";
import { listCompanies } from "@/lib/data/crm";

export default async function CompaniesPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const user = await requireUser();
  const { q } = await searchParams;
  const companies = await listCompanies(user.id, q);

  return (
    <>
      <PageHeader
        title="Entreprises"
        description="Ton CRM. Une entreprise n'existe qu'une fois (dédoublonnage par domaine)."
        actions={<SearchBox defaultValue={q} placeholder="Nom, domaine, secteur" />}
      />
      {companies.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border p-8">
          <p className="text-sm font-medium">
            {q ? "Aucune entreprise ne correspond." : "Aucune entreprise pour l'instant"}
          </p>
          {!q && (
            <p className="mt-1 max-w-md text-sm text-muted-foreground">
              Elles sont créées automatiquement quand tu importes tes contacts.{" "}
              <Link href="/contacts?import=1" className={buttonVariants({ variant: "ghost", size: "sm" })}>
                Importer des contacts
              </Link>
            </p>
          )}
        </div>
      ) : (
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border text-xs text-muted-foreground">
            <tr>
              {["Entreprise", "Domaine", "Secteur", "Lieu", "Contacts", "Candidatures"].map((h) => (
                <th key={h} className="pb-2 pr-4 font-medium">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {companies.map((c) => (
              <tr key={c.id}>
                <td className="py-2.5 pr-4 font-medium">
                  {c.name}
                  {c.isDemo && <span className="ml-2 text-xs font-normal text-warning">démo</span>}
                </td>
                <td className="py-2.5 pr-4 text-muted-foreground">
                  {c.domain ? (
                    <a
                      href={`https://${c.domain}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:underline"
                    >
                      {c.domain}
                    </a>
                  ) : (
                    "—"
                  )}
                </td>
                <td className="py-2.5 pr-4 text-muted-foreground">{c.sector ?? "—"}</td>
                <td className="py-2.5 pr-4 text-muted-foreground">{c.location ?? "—"}</td>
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
