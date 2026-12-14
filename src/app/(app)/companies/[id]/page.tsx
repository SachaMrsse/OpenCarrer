import { readablePattern } from "@/lib/outreach/email-pattern";
import { ExternalLink } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { StatusSelect } from "@/components/applications/status-select";
import { ContactRowActions } from "@/components/companies/contact-row-actions";
import { DraftEditor } from "@/components/companies/draft-editor";
import { FollowButton } from "@/components/companies/follow-button";
import { EmailStatus } from "@/components/crm/email-status";
import { ActionForm } from "@/components/ui/action-form";
import { Input, Label } from "@/components/ui/input";
import { requireUser } from "@/lib/auth/session";
import { companyApplications, companyContacts, companyDrafts, getCompany } from "@/lib/data/companies";
import { setStatusAction } from "../../applications/actions";
import {
  addContactAction,
  analyzeCompanyAction,
  findContactsAction,
  generateEmailAction,
  saveNotesAction,
  setWebsiteAction,
} from "../actions";

function Block({ title, hint, children }: { title: string; hint?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="border-t border-border py-8">
      <div className="mb-4">
        <h2 className="text-sm font-medium">{title}</h2>
        {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
      </div>
      {children}
    </section>
  );
}

export default async function CompanyPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const company = await getCompany(user.id, id);
  if (!company) notFound();
  const [contacts, apps, drafts] = await Promise.all([
    companyContacts(user.id, id),
    companyApplications(user.id, id),
    companyDrafts(user.id, id),
  ]);
  const hidden = { companyId: id };
  const best = contacts.find((c) => c.email && c.emailStatus !== "invalid");

  return (
    <div className="max-w-4xl">
      <Link href="/companies" className="text-xs text-muted-foreground hover:text-foreground">
        ← Entreprises
      </Link>
      <div className="mt-3 mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">{company.name}</h1>
          <p className="mt-1 flex flex-wrap gap-x-3 text-sm text-muted-foreground">
            {company.domain && (
              <a
                href={company.website ?? `https://${company.domain}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 hover:underline"
              >
                {company.domain} <ExternalLink className="size-3" />
              </a>
            )}
            {company.location && <span>{company.location}</span>}
            {company.source && <span>Source : {company.source}</span>}
          </p>
        </div>
        <FollowButton id={company.id} following={company.isFavorite} withLabel />
      </div>
      {!company.domain && (
        <div className="mb-6 rounded-lg border border-warning/40 bg-warning/5 p-4">
          <p className="mb-3 text-sm">Ajoute le site web : l&apos;analyse et la recherche de contacts en ont besoin.</p>
          <ActionForm
            action={setWebsiteAction}
            hidden={hidden}
            submit="Enregistrer le site"
            className="flex items-end gap-3 space-y-0"
          >
            <Input name="website" placeholder="ex. mistral.ai" aria-label="Site web" className="max-w-xs" required />
          </ActionForm>
        </div>
      )}

      <Block
        title="1. Pourquoi eux"
        hint="CarIn lit leur site (Exa) pour trouver une vraie raison de les contacter. Environ 1 requête Exa."
      >
        {company.intel ? (
          <p className="mb-4 whitespace-pre-wrap text-sm leading-relaxed">{company.intel}</p>
        ) : company.description ? (
          <p className="mb-4 text-sm leading-relaxed text-muted-foreground">{company.description}</p>
        ) : null}
        <ActionForm
          action={analyzeCompanyAction}
          hidden={hidden}
          submit={company.intel ? "Mettre à jour l'analyse" : "Analyser l'entreprise"}
          pendingLabel="Lecture du site…"
        />
      </Block>

      <Block
        title="2. Qui contacter"
        hint="Talent Acquisition et RH d'abord, puis fondateurs et dirigeants. Hunter, puis LinkedIn via Exa. 1 à 3 crédits."
      >
        {company.emailPattern && company.domain && (
          <p className="mb-3 text-xs text-muted-foreground">
            Format des adresses :{" "}
            <span className="font-mono text-foreground">
              {readablePattern(company.emailPattern)}@{company.domain}
            </span>
            . Appliqué aux personnes sans adresse (marquées « supposée »).
          </p>
        )}
        <ActionForm
          action={findContactsAction}
          hidden={hidden}
          submit="Trouver les contacts RH avec Hunter"
          pendingLabel="Recherche Hunter…"
          className="mb-4"
        />
        {contacts.length > 0 && (
          <table className="mb-4 w-full text-left text-sm">
            <thead className="border-b border-border text-xs text-muted-foreground">
              <tr>
                {["Nom", "Poste", "Email", "Statut", ""].map((h, i) => (
                  <th key={i} className="pb-2 pr-3 font-medium">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {contacts.map((c) => {
                const sources = (c.sources as { uri: string }[] | null) ?? [];
                return (
                  <tr key={c.id}>
                    <td className="py-2 pr-3 font-medium">
                      {c.linkedinUrl ? (
                        <a href={c.linkedinUrl} target="_blank" rel="noopener noreferrer" className="hover:underline">
                          {c.fullName}
                        </a>
                      ) : (
                        c.fullName
                      )}
                    </td>
                    <td className="py-2 pr-3 text-muted-foreground">{c.title ?? "—"}</td>
                    <td className="py-2 pr-3">
                      {c.email ?? <span className="text-muted-foreground">à trouver</span>}
                      {sources[0] && (
                        <a
                          href={sources[0].uri}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="ml-2 text-xs text-muted-foreground hover:underline"
                        >
                          source
                        </a>
                      )}
                    </td>
                    <td className="py-2 pr-3 whitespace-nowrap">
                      <EmailStatus status={c.emailStatus} />
                      {c.confidence != null && (
                        <span className="ml-1.5 text-xs text-muted-foreground">{c.confidence}%</span>
                      )}
                    </td>
                    <td className="py-2">
                      <ContactRowActions
                        id={c.id}
                        companyId={id}
                        canVerify={Boolean(c.email) && c.emailStatus !== "verified"}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
        <details>
          <summary className="cursor-pointer text-xs text-muted-foreground">
            Ajouter un contact à la main (LinkedIn, site…)
          </summary>
          <ActionForm action={addContactAction} hidden={hidden} submit="Ajouter le contact" className="mt-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <Input name="fullName" placeholder="Nom complet" aria-label="Nom complet" required />
              <Input name="title" placeholder="Poste" aria-label="Poste" />
              <Input name="email" type="email" placeholder="Email" aria-label="Email" />
              <Input name="linkedinUrl" placeholder="https://www.linkedin.com/in/..." aria-label="LinkedIn" />
            </div>
          </ActionForm>
        </details>
      </Block>

      <Block
        title="3. L'email"
        hint="L'IA s'appuie sur ton profil, ton CV et l'analyse ci-dessus. Elle n'invente rien ; relis toujours avant d'envoyer."
      >
        <ActionForm
          action={generateEmailAction}
          hidden={hidden}
          submit="Générer l'email personnalisé"
          pendingLabel="Rédaction… (jusqu'à 1 min)"
          variant="ink"
          className="mb-6"
        >
          <div className="flex flex-wrap gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="contactId">Destinataire</Label>
              <select
                id="contactId"
                name="contactId"
                defaultValue={best?.id ?? ""}
                className="ui-select appearance-none pr-7 block h-9 rounded-md border border-border bg-surface pl-2.5 text-sm"
              >
                <option value="">Équipe recrutement (sans nom)</option>
                {contacts.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.fullName}
                    {c.title ? `, ${c.title}` : ""}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="language">Langue</Label>
              <select
                id="language"
                name="language"
                defaultValue="fr"
                className="ui-select appearance-none pr-7 block h-9 rounded-md border border-border bg-surface pl-2.5 text-sm"
              >
                <option value="fr">Français</option>
                <option value="en">English</option>
              </select>
            </div>
          </div>
        </ActionForm>
        <div className="space-y-4">
          {drafts.map((d) => (
            <DraftEditor
              key={d.id}
              d={{
                id: d.id,
                companyId: id,
                toEmail: d.toEmail ?? "",
                subject: d.subject,
                body: d.body,
                status: d.status,
                generatedBy: d.generatedBy,
                savedAt: d.savedToMailboxAt?.toISOString() ?? null,
                folder: d.mailboxFolder,
              }}
            />
          ))}
        </div>
      </Block>

      <Block
        title="4. Suivi"
        hint="Passe la candidature en « Envoyée » une fois l'email parti, puis mets à jour selon les réponses."
      >
        {apps.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Aucune candidature : elle est créée quand tu déposes le brouillon dans ta boîte.
          </p>
        ) : (
          <ul className="divide-y divide-border">
            {apps.map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                <span>
                  {a.title}
                  <span className="ml-2 text-xs text-muted-foreground">
                    {a.kind === "spontaneous" ? "spontanée" : "offre"}
                  </span>
                </span>
                <StatusSelect id={a.id} status={a.status} action={setStatusAction} />
              </li>
            ))}
          </ul>
        )}
      </Block>

      <Block title="Notes">
        <ActionForm action={saveNotesAction} hidden={hidden} submit="Enregistrer">
          <textarea
            name="notes"
            aria-label="Notes"
            rows={4}
            defaultValue={company.notes ?? ""}
            className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
          />
        </ActionForm>
      </Block>
    </div>
  );
}
