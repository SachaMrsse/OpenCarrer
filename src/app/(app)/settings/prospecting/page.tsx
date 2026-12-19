import { ProspectingForm } from "@/components/settings/prospecting-form";
import { Card } from "@/components/ui/card";
import { requireUser } from "@/lib/auth/session";
import { getCalendarName, getPeopleTargets } from "@/lib/data/settings";
import { macCalendarFor } from "@/lib/calendar/macos";
import { hunterBudget } from "@/lib/outreach/contacts";

export default async function ProspectingSettingsPage() {
  const user = await requireUser();
  const [people, calendar, hunter] = await Promise.all([
    getPeopleTargets(user.id),
    getCalendarName(user.id),
    hunterBudget(user.id),
  ]);
  return (
    <div className="grid max-w-5xl gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
      <ProspectingForm people={people} calendar={calendar} mac={await macCalendarFor(user.id)} />
      <Card className="h-fit space-y-3 p-5 text-sm">
        <p className="eyebrow">Comment Robin trouve un email</p>
        <ol className="list-decimal space-y-2 pl-4 text-muted-foreground">
          <li>
            <span className="text-foreground">Exa</span> cherche les bonnes personnes sur LinkedIn (1 recherche par
            entreprise).
          </li>
          <li>
            <span className="text-foreground">Le format de l&apos;entreprise</span>, appris d&apos;une vraie adresse
            (jane.d@acme.com donne tim.p@acme.com) : gratuit.
          </li>
          <li>
            <span className="text-foreground">Hunter</span>, seulement pour les entreprises{" "}
            <span className="text-foreground">Cœur</span> (l&apos;étoile dans Prospection), tant qu&apos;il reste des
            crédits ce mois.
          </li>
        </ol>
        <p className="border-t border-dotted border-border pt-3 text-xs text-muted-foreground">
          {hunter
            ? `Hunter : ${hunter.left} crédits restants sur ${hunter.available} ce mois.`
            : "Hunter n'est pas connecté (Key & Connect)."}
        </p>
      </Card>
    </div>
  );
}
