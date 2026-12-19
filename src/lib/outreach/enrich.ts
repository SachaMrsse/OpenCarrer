import "server-only";
import { getIntegration, hasCredentials } from "@/lib/integrations/registry";
import { resolveCredential } from "@/lib/integrations/credentials";

/** The credential of an integration when it is usable for this user, else null. */
export async function ready(userId: string, id: string) {
  const cred = await resolveCredential(userId, getIntegration(id)!);
  return hasCredentials(getIntegration(id)!, cred, Boolean(cred.ownerAccess)) ? cred : null;
}
