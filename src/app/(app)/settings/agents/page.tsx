import { getT } from "@/lib/i18n/server";
import { CopyButton } from "@/components/assistant/copy-button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { requireUser } from "@/lib/auth/session";
import { resolveCredential } from "@/lib/integrations/credentials";
import { getIntegration } from "@/lib/integrations/registry";
import { AGENT_ACTIONS } from "@/lib/openclaw/agents";
import { listGatewayAgents } from "@/lib/openclaw/client";

async function gatewayAgents(userId: string): Promise<{ agents: string[] | null; error?: string }> {
  const t = await getT();
  const cred = await resolveCredential(userId, getIntegration("openclaw")!);
  if (!cred.secret)
    return { agents: null, error: t("OpenClaw n'est pas encore connecté (Key & Connect, ligne Agents).") };
  try {
    return { agents: await listGatewayAgents({ gatewayUrl: cred.config.gatewayUrl, token: cred.secret }) };
  } catch {
    return { agents: null, error: t("Impossible de lire la liste des agents du gateway.") };
  }
}

const SETUP = [
  {
    label: "Dans le dossier de Robin, crée les agents (le modèle utilisé est celui de ton OpenClaw, modifiable) :",
    command: "CAREEROS_AGENT_MODEL=anthropic/claude-sonnet-5-5 ./openclaw/install.sh",
  },
  {
    label: "Active l'API HTTP du gateway, puis redémarre-le :",
    command: "openclaw config set gateway.http.endpoints.chatCompletions.enabled true && openclaw daemon restart",
  },
  {
    label: "Lance « openclaw dashboard », copie le token du gateway et colle-le dans Key & Connect > Agents.",
  },
];

export default async function AgentsPage() {
  const t = await getT();
  const user = await requireUser();
  const { agents, error } = await gatewayAgents(user.id);

  return (
    <div className="max-w-3xl">
      <p className="text-sm text-muted-foreground">
        {t("Une action Robin = un agent OpenClaw dédié, avec ses propres permissions. Les agents tournent sur")}{" "}
        <span className="text-foreground">{t("ton")}</span> {t("OpenClaw, avec")}{" "}
        <span className="text-foreground">{t("tes")}</span>{" "}
        {t(
          "clés d'IA : Robin n'héberge aucun agent et ne paie rien à ta place. Toute action à effet externe (email, candidature, CV) attend ton approbation.",
        )}
      </p>

      {(agents === null || AGENT_ACTIONS.some((a) => !agents.includes(a.agentId))) && (
        <Card className="mt-6 space-y-4 p-5">
          <h2 className="text-sm font-medium">{t("Installer les agents sur ton OpenClaw")}</h2>
          <ol className="space-y-3 text-sm">
            {SETUP.map((step, i) => (
              <li key={step.label} className="space-y-1.5">
                <p className="text-muted-foreground">
                  {i + 1}. {t(step.label)}
                </p>
                {step.command && (
                  <div className="flex items-center gap-2 rounded-md bg-muted px-3 py-2">
                    <code className="flex-1 overflow-x-auto font-mono text-xs whitespace-pre">{step.command}</code>
                    <CopyButton text={step.command} />
                  </div>
                )}
              </li>
            ))}
          </ol>
        </Card>
      )}
      {error && <p className="mt-4 text-sm text-warning">{error}</p>}
      <ul className="mt-6 divide-y divide-border">
        {AGENT_ACTIONS.map((a) => {
          const installed = agents?.includes(a.agentId);
          return (
            <li key={a.action} className="flex items-start justify-between gap-6 py-4">
              <div>
                <p className="text-sm font-medium">
                  {t(a.label)} <span className="font-mono text-xs font-normal text-muted-foreground">{a.agentId}</span>
                </p>
                <p className="mt-1 text-sm text-muted-foreground">{t(a.description)}</p>
                <p className="mt-1 text-xs text-muted-foreground/80">
                  {t("Action")} <span className="font-mono">{t(a.action)}</span>{" "}
                  {t("· utilisée à partir de la Phase {0}", [a.phase])}
                  {a.requiresApproval && ` · ${t("approbation requise")}`}
                </p>
              </div>
              {agents === null ? (
                <Badge>{t("Inconnu")}</Badge>
              ) : installed ? (
                <Badge tone="success">{t("Installé")}</Badge>
              ) : (
                <Badge tone="warning">{t("Absent du gateway")}</Badge>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
