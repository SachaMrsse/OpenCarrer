export type IntegrationStatus =
  "not_configured" | "connected" | "connection_error" | "invalid_credentials" | "requires_authorization";

export interface VerifyResult {
  status: Exclude<IntegrationStatus, "not_configured">;
  message: string;
  details?: Record<string, unknown>;
}

export interface ResolvedCredential {
  secret: string | null;
  config: Record<string, string>;
  /** Where the credential comes from: saved in Settings, server env, or nowhere. */
  source: "user" | "env" | null;
  /** True when a saved secret exists but cannot be decrypted (ENCRYPTION_KEY changed). */
  unreadable?: boolean;
  /** True when the user is the instance owner (may use server-level resources). */
  ownerAccess?: boolean;
}
