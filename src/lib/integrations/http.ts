import type { VerifyResult } from "./types";

/** Maps a failed HTTP response to an explicit integration status. */
export async function statusFromResponse(res: Response, label: string): Promise<VerifyResult> {
  const body = (await res.text().catch(() => "")).slice(0, 300);
  if (res.status === 401 || res.status === 403) {
    return { status: "invalid_credentials", message: `${label} a refusé la clé (HTTP ${res.status}).` };
  }
  return { status: "connection_error", message: `${label} a répondu HTTP ${res.status}. ${body}`.trim() };
}

export function networkError(err: unknown, label: string): VerifyResult {
  const msg = err instanceof Error ? err.message : String(err);
  return { status: "connection_error", message: `${label} injoignable : ${msg}` };
}
