import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { ExtLink } from "@/components/ui/linkify";
import { NO_RESPONSE_DAYS, RELANCE_DAYS } from "@/lib/outreach/targets";

export const metadata = { title: "Docs" };

const SECTIONS = [
  { id: "parcours", title: "Le parcours" },
  { id: "entreprises", title: "Tour 1 · Entreprises" },
  { id: "personnes", title: "Tour 2 · Personnes et emails" },
  { id: "format", title: "Le format d'email" },
  { id: "ecrire", title: "Tour 3 · Écrire" },
  { id: "suivi", title: "Suivi et calendrier" },
  { id: "connect", title: "Key & Connect" },
  { id: "raccourcis", title: "Raccourcis" },
];

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  const n = SECTIONS.findIndex((s) => s.id === id) + 1;
  return (
    <section id={id} className="rule-dots-top scroll-mt-8 pt-8 pb-2">
      <h2 className="flex items-center gap-3 font-display text-2xl">
        <span className="grid size-7 place-items-center rounded-full bg-primary text-xs text-primary-foreground">
          {n}
        </span>
        {title}
      </h2>
      <div className="mt-4 max-w-2xl space-y-3 text-sm leading-relaxed text-muted-foreground [&_a]:text-foreground [&_a]:underline [&_a]:decoration-primary/50 [&_a]:underline-offset-2 [&_b]:font-medium [&_b]:text-foreground [&_code]:rounded [&_code]:bg-muted [&_code]:px-1 [&_code]:text-foreground">
        {children}
      </div>
    </section>
  );
}

export default function DocsPage() {
  return (
    <>
      <PageHeader
        eyebrow="Docs"
        title="Comment marche Robin"
        description="De la liste d'entreprises au rappel dans ton Calendrier. Tout ce que fait Robin, et ce que ça coûte."
      />
      <div className="grid gap-10 lg:grid-cols-[13rem_1fr]">
        <nav aria-label="Sommaire" className="hidden lg:block">
          <ol className="sticky top-8 space-y-1 text-sm">
            {SECTIONS.map((s, i) => (
              <li key={s.id}>
                <a
                  href={`#${s.id}`}
                  className="flex gap-2 rounded-lg px-2 py-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <span className="text-primary tabular-nums">{i + 1}</span>
                  {s.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div>
          <Section id="parcours" title="Le parcours">
            <p>
              Robin sert à une chose : envoyer des <b>candidatures spontanées</b> aux bonnes personnes. Tout se passe
              dans <Link href="/spontaneous">Prospection</Link>, en trois tours, puis dans{" "}
              <Link href="/applications">Suivi</Link>.
            </p>
            <ol className="list-decimal space-y-1 pl-5">
              <li>Trouver des entreprises qui collent à ton profil.</li>
              <li>Trouver les personnes (talent acquisition, associés) et leurs emails.</li>
              <li>Écrire un email personnalisé, avec ton CV et ta lettre de recommandation.</li>
              <li>Suivre les réponses : les dates partent dans le Calendrier de ton Mac.</li>
            </ol>
          </Section>

          <Section id="entreprises" title="Tour 1 · Entreprises">
            <p>
              <b>Scoop</b> cherche des entreprises de tes secteurs que tu n&apos;as pas encore, à partir de ton{" "}
              <Link href="/profile">profil</Link> (secteurs, postes, villes, type de poste). Chaque clic essaie une
              autre idée. <b>Tout suivre</b> ajoute tous les résultats d&apos;un coup.
            </p>
            <p>
              Le petit rouge-gorge sert de favori. <b>Contour orange</b> : pas suivie. <b>Plein orange</b> : suivie. En{" "}
              <b>Cœur</b>, l&apos;entreprise a droit aux crédits Hunter.
            </p>
          </Section>

          <Section id="personnes" title="Tour 2 · Personnes et emails">
            <p>Pour chaque entreprise, Robin cherche dans cet ordre, du gratuit au payant :</p>
            <ol className="list-decimal space-y-1 pl-5">
              <li>
                <b>LinkedIn</b> avec Exa : les recruteurs et associés, environ 1 à 2 recherches par personne.
              </li>
              <li>
                <b>Le format d&apos;email</b> de l&apos;entreprise, s&apos;il est connu : gratuit.
              </li>
              <li>
                <b>Hunter</b>, seulement pour les entreprises en Cœur : 1 crédit par email, 50 par mois.
              </li>
            </ol>
            <p>
              Plus tu as de contacts, plus l&apos;export est utile :{" "}
              <Link href="/export/contacts">Exporter les contacts</Link> donne un fichier CSV.
            </p>
          </Section>

          <Section id="format" title="Le format d'email">
            <p>
              Un seul email connu suffit pour deviner les autres. Si <code>jane.d@acme.com</code> existe, Robin en
              déduit le format <code>prénom.initiale</code>, et Tim Parker devient <code>tim.p@acme.com</code>.
            </p>
            <p>
              Un email deviné est marqué <b>supposé</b>. Il devient <b>vérifié</b> quand Hunter le confirme.
            </p>
          </Section>

          <Section id="ecrire" title="Tour 3 · Écrire">
            <p>
              Le modèle se règle dans <Link href="/settings/message">Paramètres, Message</Link>. Robin remplace les mots
              entre accolades :
            </p>
            <ul className="space-y-1 pl-1">
              <li>
                <code>{"{{accroche}}"}</code> la phrase d&apos;ouverture, écrite par l&apos;IA à partir de leur site.
              </li>
              <li>
                <code>{"{{interet}}"}</code> pourquoi cette entreprise.
              </li>
              <li>
                <code>{"{{recherche}}"}</code> ce que tu cherches : type, période, durée (dans ton profil).
              </li>
              <li>
                <code>{"{{nom}}"}</code> et <code>{"{{coordonnees}}"}</code> ta signature, avec les moyens de contact
                que tu as cochés.
              </li>
            </ul>
            <p>Ton CV par défaut et ta lettre de recommandation sont joints à chaque email.</p>
          </Section>

          <Section id="suivi" title="Suivi et calendrier">
            <p>
              Quand on te répond, clique <b>On m&apos;a répondu</b> sur la carte : <b>Réponse</b> (« reviens en décembre
              »), <b>Appel</b> ou <b>Non</b>. La date part dans le calendrier « Robin » de l&apos;app Calendrier de ton
              Mac. Un Non supprime l&apos;événement.
            </p>
            <p>
              Une candidature envoyée depuis {RELANCE_DAYS} jours est marquée <b>À relancer</b>. Sans réponse après{" "}
              {NO_RESPONSE_DAYS} jours, elle passe dans Non.
            </p>
            <p>
              <b>Une seule candidature en cours par entreprise.</b> Robin refuse d&apos;en créer une deuxième, et le
              filtre <b>Doublons</b> montre celles qui existent déjà. Survole une carte puis clique la corbeille pour la
              supprimer.
            </p>
          </Section>

          <Section id="connect" title="Key & Connect">
            <p>
              Les clés se collent dans <Link href="/settings">Key &amp; Connect</Link>. Elles restent sur ton
              ordinateur, chiffrées.
            </p>
            <ul className="space-y-1 pl-1">
              <li>
                <b>Exa</b> : <ExtLink href="https://dashboard.exa.ai/api-keys">dashboard.exa.ai</ExtLink>
              </li>
              <li>
                <b>Hunter</b> : <ExtLink href="https://hunter.io/api-keys">hunter.io/api-keys</ExtLink>
              </li>
              <li>
                <b>Gmail</b> :{" "}
                <ExtLink href="https://console.cloud.google.com/apis/credentials">console.cloud.google.com</ExtLink>,
                les étapes sont dans Key &amp; Connect.
              </li>
              <li>
                <b>IA</b> : <ExtLink href="https://console.anthropic.com/settings/keys">Anthropic</ExtLink>,{" "}
                <ExtLink href="https://platform.openai.com/api-keys">OpenAI</ExtLink> ou{" "}
                <ExtLink href="https://aistudio.google.com/apikey">Google AI Studio</ExtLink>.
              </li>
            </ul>
          </Section>

          <Section id="raccourcis" title="Raccourcis">
            <ul className="space-y-1 pl-1">
              <li>
                <code>⌘K</code> rechercher une entreprise, une personne ou une candidature.
              </li>
              <li>
                <code>⌘,</code> ouvrir les paramètres.
              </li>
            </ul>
          </Section>
        </div>
      </div>
    </>
  );
}
