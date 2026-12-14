import { IntegrationCard } from "@/components/settings/integration-card";
import { requireUser } from "@/lib/auth/session";
import { getIntegrationView } from "@/lib/integrations/credentials";
import { INTEGRATIONS } from "@/lib/integrations/registry";

export default async function IntegrationsPage() {
  const user = await requireUser();
  const views = await Promise.all(INTEGRATIONS.map((def) => getIntegrationView(user.id, def)));

  return (
    <div className="max-w-3xl">
      <p className="mb-2 text-sm text-muted-foreground">
        Chaque intégration est indépendante : Career OS fonctionne sans aucune d&apos;elles. Les clés sont chiffrées
        côté serveur et ne sont jamais renvoyées au navigateur. Les coûts des fournisseurs sont à ta charge.
      </p>
      {INTEGRATIONS.map((def, i) => (
        <IntegrationCard
          key={def.id}
          id={def.id}
          name={def.name}
          category={def.category}
          description={def.description}
          capabilities={def.capabilities}
          secretLabel={def.secretLabel}
          secretPlaceholder={def.secretPlaceholder}
          fields={def.fields.map(({ key, label, placeholder }) => ({ key, label, placeholder }))}
          setup={def.setup}
          costNote={def.costNote}
          available={def.available}
          availableInPhase={def.availableInPhase}
          view={views[i]}
        />
      ))}
    </div>
  );
}
