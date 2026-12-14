import Link from "next/link";
import { EmailStatus } from "@/components/crm/email-status";
import { ImportSection } from "@/components/crm/import-section";
import { SearchBox } from "@/components/crm/search-box";
import { PageHeader } from "@/components/layout/page-header";
import { buttonVariants } from "@/components/ui/button";
import { requireUser } from "@/lib/auth/session";
import { listContacts } from "@/lib/data/crm";

export default async function ContactsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; import?: string }>;
}) {
  const user = await requireUser();
  const { q, import: importOpen } = await searchParams;
  const contacts = await listContacts(user.id, q);
  const showImport = importOpen === "1";

  return (
    <>
      <PageHeader
        title="Contacts"
        description="Les personnes que tu connais déjà. Les agents ne rechercheront pas ce qui est ici."
        actions={
          <>
            <SearchBox defaultValue={q} placeholder="Nom, email, poste, entreprise" />
            <Link
              href={showImport ? "/contacts" : "/contacts?import=1"}
              className={buttonVariants({ variant: showImport ? "ghost" : "primary", size: "md" })}
            >
              {showImport ? "Fermer l'import" : "Importer Excel / CSV"}
            </Link>
          </>
        }
      />
      {showImport && <ImportSection />}

      {contacts.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border p-8">
          <p className="text-sm font-medium">{q ? "Aucun contact ne correspond." : "Aucun contact pour l'instant"}</p>
          {!q && (
            <p className="mt-1 max-w-md text-sm text-muted-foreground">
              Importe la liste que tu as déjà (Excel ou CSV). Les doublons sont détectés automatiquement, et les
              entreprises sont créées au passage.
            </p>
          )}
        </div>
      ) : (
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border text-xs text-muted-foreground">
            <tr>
              {["Nom", "Poste", "Entreprise", "Email", "", "Source"].map((h, i) => (
                <th key={i} className="pb-2 pr-4 font-medium">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {contacts.map((c) => (
              <tr key={c.id}>
                <td className="py-2.5 pr-4 font-medium">
                  {c.fullName}
                  {c.linkedinUrl && (
                    <a
                      href={c.linkedinUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ml-2 text-xs font-normal text-primary hover:underline"
                    >
                      LinkedIn
                    </a>
                  )}
                </td>
                <td className="py-2.5 pr-4 text-muted-foreground">{c.title ?? "—"}</td>
                <td className="py-2.5 pr-4">
                  {c.companyId ? (
                    <Link href={`/companies/${c.companyId}`} className="hover:underline">
                      {c.company}
                    </Link>
                  ) : (
                    "—"
                  )}
                </td>
                <td className="py-2.5 pr-4 text-muted-foreground">{c.email ?? "—"}</td>
                <td className="py-2.5 pr-4">
                  <span className="whitespace-nowrap">
                    <EmailStatus status={c.emailStatus} />
                    {c.confidence != null && (
                      <span className="ml-1.5 text-xs text-muted-foreground">{c.confidence}%</span>
                    )}
                  </span>
                </td>
                <td className="py-2.5 text-xs text-muted-foreground">{c.isDemo ? "Démo" : (c.source ?? "—")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
