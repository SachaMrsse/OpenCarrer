import Link from "next/link";
import { EmailStatus } from "@/components/crm/email-status";
import { ContactsTabs } from "@/components/crm/contacts-tabs";
import { ExportLink } from "@/components/crm/export-link";
import { ImportSection } from "@/components/crm/import-section";
import { SearchBox } from "@/components/crm/search-box";
import { PageHeader } from "@/components/layout/page-header";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/card";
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
        eyebrow="Contacts · Personnes"
        title="Les gens à qui écrire"
        description="Les personnes que tu connais ou que CarIn a trouvées. Les agents ne recherchent pas ce qui est déjà ici."
        actions={
          <>
            <SearchBox defaultValue={q} placeholder="Nom, email, poste, entreprise" />
            <ExportLink type="contacts" />
            <Link
              href={showImport ? "/contacts" : "/contacts?import=1"}
              className={buttonVariants({ variant: showImport ? "ghost" : "primary", size: "md" })}
            >
              {showImport ? "Fermer l'import" : "Importer Excel"}
            </Link>
          </>
        }
      />
      <ContactsTabs active="people" />
      {showImport && <ImportSection />}

      {contacts.length === 0 ? (
        <EmptyState title={q ? "Aucun contact ne correspond." : "Aucun contact pour l'instant"}>
          {!q &&
            "Importe la liste que tu as déjà (Excel ou CSV). Les doublons sont détectés automatiquement, et les entreprises sont créées au passage."}
        </EmptyState>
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
