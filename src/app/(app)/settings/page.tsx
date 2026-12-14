import { IntegrationCard } from "@/components/settings/integration-card";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth/session";
import { getAIPreference } from "@/lib/data/settings";
import { claudeCliEnabled } from "@/lib/ai/providers/claude-cli";
import { getOwnerId } from "@/lib/auth/owner";
import { getIntegrationView } from "@/lib/integrations/credentials";
import { INTEGRATIONS } from "@/lib/integrations/registry";
import { setAIPreferenceAction } from "./actions";

const AI_OPTIONS = [
  { value: "auto", label: "Automatique (abonnement Claude d'abord, puis clés API)" },
  { value: "claude-cli", label: "Claude (abonnement, via CLI)" },
  { value: "anthropic", label: "Anthropic (clé API)" },
  { value: "openai", label: "OpenAI (clé API)" },
];

export default async function IntegrationsPage() {
  const user = await requireUser();
  // The local Claude subscription is a self-hosting convenience for the owner.
  // Everyone else (and every open-source install by default) uses API keys.
  const cliVisible = claudeCliEnabled() && (await getOwnerId()) === user.id;
  const integrations = INTEGRATIONS.filter((d) => !d.ownerOnly || cliVisible);
  const aiOptions = AI_OPTIONS.filter((o) => o.value !== "claude-cli" || cliVisible).map((o) =>
    o.value === "auto" && !cliVisible ? { ...o, label: "Automatique (première clé API configurée)" } : o,
  );
  const [views, aiPreference] = await Promise.all([
    Promise.all(integrations.map((def) => getIntegrationView(user.id, def))),
    getAIPreference(user.id),
  ]);

  return (
    <div className="max-w-3xl">
      <p className="mb-2 text-sm text-muted-foreground">
        Chaque intégration est indépendante : Career OS fonctionne sans aucune d&apos;elles. Les clés sont chiffrées
        côté serveur et ne sont jamais renvoyées au navigateur. Les coûts des fournisseurs sont à ta charge.
      </p>
      <form action={setAIPreferenceAction} className="mt-6 flex flex-wrap items-end gap-3 rounded-lg bg-muted/60 p-4">
        <div className="space-y-1.5">
          <label htmlFor="aiProvider" className="text-xs font-medium text-muted-foreground">
            IA utilisée par Career OS
          </label>
          <select
            id="aiProvider"
            name="aiProvider"
            defaultValue={aiPreference === "claude-cli" && !cliVisible ? "auto" : aiPreference}
            className="block h-9 rounded-md border border-border bg-surface px-2 text-sm"
          >
            {aiOptions.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
        <Button type="submit" size="sm">
          Enregistrer
        </Button>
      </form>
      {integrations.map((def, i) => (
        <IntegrationCard
          key={def.id}
          id={def.id}
          name={def.name}
          category={def.category}
          description={def.description}
          capabilities={def.capabilities}
          requiresSecret={def.requiresSecret}
          secretLabel={def.secretLabel}
          secretPlaceholder={def.secretPlaceholder}
          fields={def.fields.map(({ key, label, placeholder, type }) => ({ key, label, placeholder, type }))}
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
