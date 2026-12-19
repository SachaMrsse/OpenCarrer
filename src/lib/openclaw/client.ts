import { getT } from "@/lib/i18n/server";
import "server-only";
import { networkError, statusFromResponse } from "@/lib/integrations/http";
import type { VerifyResult } from "@/lib/integrations/types";

// Talks to the OpenClaw gateway's OpenAI-compatible HTTP API.
// Requires gateway.http.endpoints.chatCompletions.enabled = true in openclaw.json.

export interface OpenClawConnection {
  gatewayUrl: string;
  token: string;
}

function base(url: string) {
  return url.replace(/\/+$/, "");
}

export async function listGatewayAgents(conn: OpenClawConnection): Promise<string[]> {
  const res = await fetch(`${base(conn.gatewayUrl)}/v1/models`, {
    headers: { Authorization: `Bearer ${conn.token}` },
    signal: AbortSignal.timeout(10_000),
    cache: "no-store",
  });
  if (!res.ok) throw Object.assign(new Error(`HTTP ${res.status}`), { response: res });
  const json = (await res.json()) as { data: { id: string }[] };
  // ids look like "openclaw", "openclaw/default", "openclaw/<agentId>"
  return json.data
    .map((m) => m.id)
    .filter((id) => id.startsWith("openclaw/") && id !== "openclaw/default")
    .map((id) => id.slice("openclaw/".length));
}

export async function verifyOpenClaw(conn: OpenClawConnection): Promise<VerifyResult> {
  const t = await getT();
  try {
    const agents = await listGatewayAgents(conn);
    const careerAgents = agents.filter((a) => a.startsWith("careeros-"));
    return {
      status: "connected",
      message: `Gateway joignable. ${agents.length} agents visibles, dont ${careerAgents.length} agents Robin.`,
      details: { agents: careerAgents },
    };
  } catch (err) {
    const res = (err as { response?: Response }).response;
    if (res?.status === 404) {
      return {
        status: "connection_error",
        message: t(
          "Gateway joignable mais l'API HTTP est désactivée. Active gateway.http.endpoints.chatCompletions.enabled (voir docs/openclaw.md).",
        ),
      };
    }
    if (res) return statusFromResponse(res, "OpenClaw");
    return networkError(err, t("OpenClaw (le gateway est-il lancé ?)"));
  }
}
