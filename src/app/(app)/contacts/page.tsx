import { Plus, Upload } from "lucide-react";
import { ContactsTable } from "@/components/crm/contacts-table";
import { ContactsTabs } from "@/components/crm/contacts-tabs";
import { ExportLink } from "@/components/crm/export-link";
import { ImportSection } from "@/components/crm/import-section";
import { PageHeader } from "@/components/layout/page-header";
import { ActionForm } from "@/components/ui/action-form";
import { EmptyState } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { PanelToolbar } from "@/components/ui/panel-toolbar";
import { requireUser } from "@/lib/auth/session";
import { PHONE_KINDS } from "@/lib/contacts/phone";
import { listContacts } from "@/lib/data/crm";
import { addContactFromListAction } from "./actions";

export default async function ContactsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; import?: string }>;
}) {
  const user = await requireUser();
  const { q, import: importOpen } = await searchParams;
  const contacts = await listContacts(user.id, q, 5000);

  return (
    <>
      <PageHeader
        eyebrow="Contacts · Personnes"
        title="Les gens à qui écrire"
        description="Les personnes que tu connais ou que Robin a trouvées. Filtre en un clic, la loupe complète LinkedIn et email."
      />
      <ContactsTabs active="people" />
      <PanelToolbar
        initial={importOpen === "1" ? "import" : undefined}
        aside={
          <>
            <ExportLink type="contacts" />
          </>
        }
        panels={[
          {
            id: "add",
            label: "Ajouter un contact",
            icon: <Plus className="size-4" />,
            primary: true,
            hint: "L'entreprise est retrouvée par son nom, ou créée.",
            content: (
              <ActionForm action={addContactFromListAction} submit="Ajouter" pendingLabel="Ajout…">
                <div className="grid gap-3 sm:grid-cols-3">
                  <Input name="fullName" placeholder="Prénom Nom" aria-label="Nom" required />
                  <Input name="title" placeholder="Poste" aria-label="Poste" />
                  <Input name="companyName" placeholder="Entreprise" aria-label="Entreprise" />
                  <Input name="email" type="email" placeholder="Email" aria-label="Email" />
                  <div className="flex gap-2">
                    <Select
                      name="phoneKind"
                      defaultValue="mobile"
                      aria-label="Type de numéro"
                      className="w-32 shrink-0"
                    >
                      {PHONE_KINDS.map((k) => (
                        <option key={k.id} value={k.id}>
                          {k.label}
                        </option>
                      ))}
                    </Select>
                    <Input name="phone" type="tel" placeholder="Téléphone" aria-label="Téléphone" />
                  </div>
                  <Input name="linkedinUrl" placeholder="https://www.linkedin.com/in/…" aria-label="LinkedIn" />
                </div>
              </ActionForm>
            ),
          },
          {
            id: "import",
            label: "Importer",
            icon: <Upload className="size-4" />,
            hint: "Excel ou CSV. Les doublons sont détectés, les entreprises créées au passage.",
            content: <ImportSection />,
          },
        ]}
      />

      {contacts.length === 0 ? (
        <EmptyState title={q ? "Aucun contact ne correspond." : "Aucun contact pour l'instant"}>
          {!q && "Ajoute une personne ou importe la liste que tu as déjà (Excel ou CSV)."}
        </EmptyState>
      ) : (
        <ContactsTable rows={contacts} />
      )}
    </>
  );
}
