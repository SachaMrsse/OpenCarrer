import { googleRedirectUri } from "@/lib/email/google";
import { microsoftRedirectUri } from "@/lib/email/microsoft";
import Link from "next/link";
import { IntegrationCard } from "@/components/settings/integration-card";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { claudeCliEnabled } from "@/lib/ai/providers/claude-cli";
import { resolveAI } from "@/lib/ai/resolve";
import { getOwnerId } from "@/lib/auth/owner";
import { requireUser } from "@/lib/auth/session";
import { getAIPreference } from "@/lib/data/settings";
import { getIntegrationView, type IntegrationView } from "@/lib/integrations/credentials";
import { INTEGRATIONS, type IntegrationDefinition, type IntegrationId } from "@/lib/integrations/registry";
import { cn } from "@/lib/utils";
import { setAIPreferenceAction } from "./actions";

// One row per need. Inside a row, the user picks one provider.
const GROUPS: { title: string; need: string; ids: IntegrationId[] }[] = [
  {
    title: "Intelligence artificielle",
    need: "Rédige tes CV, lettres et emails.",
    ids: ["claude-cli", "anthropic", "openai", "gemini"],
  },
  { title: "Recherche web", need: "Trouve des entreprises, des offres et lit leurs sites.", ids: ["exa"] },
  { title: "Emails professionnels", need: "Trouve et vérifie l'email des recruteurs et dirigeants.", ids: ["hunter"] },
  {
    title: "Boîte mail",
    need: "Reçoit les brouillons prêts à envoyer, avec ton CV.",
    ids: ["gmail", "outlook", "email"],
  },
  { title: "Agents", need: "Fait travailler tes agents OpenClaw sur des listes entières.", ids: ["openclaw"] },
];

// What the person should do next, in plain words, for a need.
function nextStep(
  title: string,
  items: { def: IntegrationDefinition; view: IntegrationView }[],
): { done: boolean; text: string } {
  const on = items.find((x) => x.view.status === "connected");
  if (on) {
    const how = on.def.id === "claude-cli" ? " via ton abonnement, sans clé API" : "";
    return { done: true, text: `${on.def.name} connecté${how}.` };
  }
  const refused = items.find((x) => x.view.status === "invalid_credentials");
  if (refused?.def.id === "email")
    return { done: false, text: "Mot de passe refusé : il faut un mot de passe d'application Google, pas le tien." };
  if (refused) return { done: false, text: `${refused.def.name} : clé refusée, vérifie-la.` };
  const hints: Record<string, string> = {
    "Intelligence artificielle": "Colle une clé Anthropic, OpenAI ou Gemini.",
    "Recherche web": "Colle ta clé Exa (exa.ai).",
    "Emails professionnels": "Colle ta clé Hunter (hunter.io/api-keys).",
    "Boîte mail": items.some((x) => x.def.oauth?.ready())
      ? "Connecte Gmail ou Outlook en un clic."
      : "Gmail en un clic demande une app Google (étapes ci-dessous), sinon un mot de passe d'application.",
    Agents: "Optionnel : colle le token de ton gateway OpenClaw.",
  };
  return { done: false, text: hints[title] ?? "À connecter." };
}

const DOT: Record<string, string> = {
  connected: "bg-success",
  not_configured: "bg-neutral/50",
  requires_authorization: "bg-warning",
  connection_error: "bg-danger",
  invalid_credentials: "bg-danger",
};

const OAUTH_ERRORS: Record<string, string> = {
  config: "La connexion n'est pas encore activée sur ce serveur : voir les étapes ci-dessous.",
  state: "La connexion a expiré, recommence.",
  scope: "Coche l'accès « Gérer les brouillons et envoyer » sur l'écran Google, sinon CarIn ne peut rien préparer.",
  access_denied: "Tu as refusé l'accès sur l'écran de connexion.",
};

export default async function ConnectionsPage({
  searchParams,
}: {
  searchParams: Promise<{ p?: string; err?: string }>;
}) {
  const user = await requireUser();
  const { p: picked, err } = await searchParams;
  const cliVisible = claudeCliEnabled() && (await getOwnerId()) === user.id;
  const defs = INTEGRATIONS.filter((d) => !d.ownerOnly || cliVisible);
  const [views, aiPreference, ai] = await Promise.all([
    Promise.all(defs.map((d) => getIntegrationView(user.id, d))),
    getAIPreference(user.id),
    resolveAI(user.id),
  ]);
  const byId = new Map<string, { def: IntegrationDefinition; view: IntegrationView }>(
    defs.map((d, i) => [d.id, { def: d, view: views[i] }]),
  );

  return (
    <div className="max-w-4xl space-y-4">
      <p className="text-sm text-muted-foreground">
        Tout est optionnel : CarIn fonctionne sans aucune connexion. Tes clés sont chiffrées sur ton serveur et ne
        reviennent jamais dans le navigateur. Les coûts des fournisseurs sont à ta charge.
      </p>
      {err && (
        <p role="alert" className="rounded-md bg-danger/10 px-3 py-2 text-sm text-danger">
          {OAUTH_ERRORS[err] ?? `Connexion impossible : ${err}`}
        </p>
      )}
      <Card className="p-5">
        <p className="eyebrow">Où tu en es</p>
        <ol className="mt-3 divide-y divide-border">
          {GROUPS.map((g, i) => {
            const items = g.ids.map((id) => byId.get(id)).filter((x) => x !== undefined);
            if (items.length === 0) return null;
            const step = nextStep(g.title, items);
            return (
              <li key={g.title} className="flex items-center gap-3 py-2.5 text-sm">
                <span
                  className={cn(
                    "grid size-6 shrink-0 place-items-center rounded-full font-mono text-[11px]",
                    step.done ? "bg-success text-white" : "border border-border text-muted-foreground",
                  )}
                >
                  {step.done ? "✓" : i + 1}
                </span>
                <span className="w-44 shrink-0 font-medium">{g.title}</span>
                <span className={cn("min-w-0 flex-1", step.done ? "text-muted-foreground" : "text-foreground")}>
                  {step.text}
                </span>
              </li>
            );
          })}
        </ol>
      </Card>
      {GROUPS.map((g) => {
        const items = g.ids.map((id) => byId.get(id)).filter((x) => x !== undefined);
        if (items.length === 0) return null;
        const selected =
          items.find((x) => x.def.id === picked) ??
          (picked ? undefined : items.find((x) => x.view.status === "connected")) ??
          (picked ? undefined : items.length === 1 ? items[0] : undefined);
        const isAI = g.ids.includes("anthropic");
        return (
          <Card key={g.title} className="p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-sm font-medium">{g.title}</h2>
              <p className="text-xs text-muted-foreground">{g.need}</p>
            </div>
            <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {items.map(({ def, view }) => {
                const active = selected?.def.id === def.id;
                const inUse = isAI && ai?.provider.id === def.id;
                return (
                  <Link
                    key={def.id}
                    href={`/settings?p=${def.id}`}
                    scroll={false}
                    aria-current={active ? "true" : undefined}
                    className={cn(
                      "rounded-md border px-3 py-2.5 text-left transition-colors",
                      active ? "border-foreground/60 bg-muted/50" : "border-border hover:border-foreground/30",
                    )}
                  >
                    <span className="flex items-center gap-2 text-sm font-medium">
                      <span className={cn("size-2 rounded-full", DOT[view.status])} />
                      {def.name}
                    </span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">
                      {inUse
                        ? "Utilisée par CarIn"
                        : view.status === "connected"
                          ? "Connecté"
                          : def.oauth && !def.oauth.ready()
                            ? "Indisponible ici"
                            : "Non connecté"}
                    </span>
                  </Link>
                );
              })}
            </div>
            {isAI && (
              <form
                action={setAIPreferenceAction}
                className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted-foreground"
              >
                <label htmlFor="aiProvider">IA à utiliser :</label>
                <select
                  id="aiProvider"
                  name="aiProvider"
                  defaultValue={aiPreference === "claude-cli" && !cliVisible ? "auto" : aiPreference}
                  className="ui-select appearance-none pr-7 h-7 rounded-md border border-border bg-surface pl-2.5 text-xs text-foreground"
                >
                  <option value="auto">Automatique (la première connectée)</option>
                  {items.map(({ def }) => (
                    <option key={def.id} value={def.id}>
                      {def.name}
                    </option>
                  ))}
                </select>
                <Button type="submit" size="sm" variant="ghost" className="h-7">
                  Enregistrer
                </Button>
              </form>
            )}
            {selected && (
              <div className="mt-2 border-t border-border">
                <IntegrationCard
                  id={selected.def.id}
                  name={selected.def.name}
                  category={selected.def.category}
                  description={selected.def.description}
                  capabilities={selected.def.capabilities}
                  requiresSecret={selected.def.requiresSecret}
                  secretLabel={selected.def.secretLabel}
                  secretPlaceholder={selected.def.secretPlaceholder}
                  fields={
                    selected.def.oauth
                      ? []
                      : selected.def.fields.map(({ key, label, placeholder, type }) => ({
                          key,
                          label,
                          placeholder,
                          type,
                        }))
                  }
                  setup={selected.def.setup}
                  costNote={selected.def.costNote}
                  available={selected.def.available}
                  availableInPhase={selected.def.availableInPhase}
                  oauth={
                    selected.def.oauth && {
                      provider: selected.def.oauth.provider,
                      start: selected.def.oauth.start,
                      ready: selected.def.oauth.ready(),
                      redirect: selected.def.id === "gmail" ? googleRedirectUri() : microsoftRedirectUri(),
                    }
                  }
                  view={selected.view}
                />
              </div>
            )}
          </Card>
        );
      })}
    </div>
  );
}
