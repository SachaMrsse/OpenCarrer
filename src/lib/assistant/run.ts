import "server-only";
import { and, desc, eq, sql } from "drizzle-orm";
import { resolveAI } from "@/lib/ai/resolve";
import { db, schema } from "@/lib/db";
import { MissingIntegrationError } from "@/lib/integrations/credentials";
import { buildSystemPrompt, buildUserPrompt, type AssistantInput } from "./prompt";

const { agentRuns, companies, profiles, user: users } = schema;

/** What the CRM already knows about a company the user named: saves a research step. */
async function companyContext(userId: string, name: string | undefined) {
  if (!name) return undefined;
  const [c] = await db
    .select({
      description: companies.description,
      intel: companies.intel,
      sector: companies.sector,
      location: companies.location,
      domain: companies.domain,
    })
    .from(companies)
    .where(and(eq(companies.userId, userId), sql`lower(${companies.name}) = lower(${name})`))
    .limit(1);
  if (!c) return undefined;
  const lines = [
    c.domain && `Site : ${c.domain}`,
    c.sector && `Secteur : ${c.sector}`,
    c.location && `Lieu : ${c.location}`,
    c.description && `Description : ${c.description}`,
    c.intel && `Analyse : ${c.intel}`,
  ].filter(Boolean);
  return lines.length ? lines.join("\n") : undefined;
}
const AGENT = "career-manager";

/** Runs one Assistant request with the configured AI and logs it in agent_runs. */
export async function runAssistant(userId: string, input: AssistantInput) {
  const ai = await resolveAI(userId);
  if (!ai) throw new MissingIntegrationError("Connecte une IA dans Paramètres > Connexions.");
  const [[p], [me], companyInfo] = await Promise.all([
    db.select().from(profiles).where(eq(profiles.userId, userId)),
    db.select({ name: users.name, email: users.email }).from(users).where(eq(users.id, userId)),
    companyContext(userId, input.company),
  ]);
  const [run] = await db
    .insert(agentRuns)
    .values({ userId, action: `assistant.${input.task}`, agentId: AGENT, status: "running", input })
    .returning({ id: agentRuns.id });
  try {
    const res = await ai.provider.chat(ai.apiKey, {
      model: ai.model,
      system: buildSystemPrompt(input.task, input.language),
      maxTokens: input.task === "cv" ? 3000 : 1800,
      messages: [
        {
          role: "user",
          content: buildUserPrompt(
            {
              name: me?.name ?? "",
              headline: p?.headline,
              summary: p?.summary,
              background: p?.background,
              availability: p?.availability,
              targetRoles: p?.targetRoles ?? [],
              targetLocations: p?.targetLocations ?? [],
              skills: p?.skills ?? [],
              languages: p?.languages ?? [],
              phone: p?.phone,
              email: p?.professionalEmail ?? me?.email,
              linkedinUrl: p?.linkedinUrl,
              websiteUrl: p?.websiteUrl,
            },
            { ...input, companyInfo },
          ),
        },
      ],
    });
    const output = {
      text: res.text.trim(),
      model: `${ai.provider.name}${res.model ? ` (${res.model})` : ""}`,
      usage: res.usage,
    };
    await db.update(agentRuns).set({ status: "done", output, finishedAt: new Date() }).where(eq(agentRuns.id, run.id));
    return { id: run.id, ...output };
  } catch (err) {
    await db
      .update(agentRuns)
      .set({ status: "error", error: err instanceof Error ? err.message : String(err), finishedAt: new Date() })
      .where(eq(agentRuns.id, run.id));
    throw err;
  }
}

export function listAssistantRuns(userId: string) {
  return db
    .select()
    .from(agentRuns)
    .where(and(eq(agentRuns.userId, userId), eq(agentRuns.agentId, AGENT)))
    .orderBy(desc(agentRuns.startedAt))
    .limit(20);
}

export async function deleteAssistantRun(userId: string, id: string) {
  await db.delete(agentRuns).where(and(eq(agentRuns.userId, userId), eq(agentRuns.id, id)));
}
