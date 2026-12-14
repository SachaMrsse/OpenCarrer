import { Badge } from "@/components/ui/badge";
import { requireUser } from "@/lib/auth/session";
import { resolveCredential } from "@/lib/integrations/credentials";
import { getIntegration } from "@/lib/integrations/registry";
import { AGENT_ACTIONS } from "@/lib/openclaw/agents";
import { listGatewayAgents } from "@/lib/openclaw/client";

async function gatewayAgents(userId: string): Promise<{ agents: string[] | null; error?: string }> {
  const cred = await resolveCredential(userId, getIntegration("openclaw")!);
  if (!cred.secret) return { agents: null, error: "OpenClaw n'est pas configuré (onglet Intégrations)." };
  try {
    return { agents: await listGatewayAgents({ gatewayUrl: cred.config.gatewayUrl, token: cred.secret }) };
  } catch {
    return { agents: null, error: "Impossible de lire la liste des agents du gateway." };
  }
}

export default async function AgentsPage() {
  const user = await requireUser();
  const { agents, error } = await gatewayAgents(user.id);

  return (
    <div className="max-w-3xl">
      <p className="text-sm text-muted-foreground">
        Une action Career OS = un agent OpenClaw dédié, avec ses propres permissions. Career Manager coordonne les
        autres. Toute action à effet externe (email, candidature, modification de CV) attend ton approbation.
      </p>
      {error && <p className="mt-3 text-sm text-warning">{error}</p>}
      <ul className="mt-6 divide-y divide-border">
        {AGENT_ACTIONS.map((a) => {
          const installed = agents?.includes(a.agentId);
          return (
            <li key={a.action} className="flex items-start justify-between gap-6 py-4">
              <div>
                <p className="text-sm font-medium">
                  {a.label} <span className="font-mono text-xs font-normal text-muted-foreground">{a.agentId}</span>
                </p>
                <p className="mt-1 text-sm text-muted-foreground">{a.description}</p>
                <p className="mt-1 text-xs text-muted-foreground/80">
                  Action <span className="font-mono">{a.action}</span> · utilisée à partir de la Phase {a.phase}
                  {a.requiresApproval && " · approbation requise"}
                </p>
              </div>
              {agents === null ? (
                <Badge>Inconnu</Badge>
              ) : installed ? (
                <Badge tone="success">Installé</Badge>
              ) : (
                <Badge tone="warning">Absent du gateway</Badge>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
