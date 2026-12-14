import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { anthropicProvider } from "@/lib/ai/providers/anthropic";
import { openaiProvider } from "@/lib/ai/providers/openai";
import { verifyOpenClaw } from "@/lib/openclaw/client";
import { exaProvider } from "@/lib/search/providers/exa";
import { networkError } from "./http";
import type { ResolvedCredential, VerifyResult } from "./types";

export type IntegrationId = "anthropic" | "openai" | "exa" | "openclaw" | "gmail";

export interface ConfigField {
  key: string;
  label: string;
  placeholder: string;
  envVar: string;
  defaultValue?: string;
}

export interface IntegrationDefinition {
  id: IntegrationId;
  name: string;
  category: "IA" | "Recherche" | "Agents" | "Email";
  description: string;
  capabilities: string[];
  secretLabel: string;
  secretPlaceholder: string;
  envSecret: string;
  fields: ConfigField[];
  setup: string[];
  costNote?: string;
  /** False when the integration is planned but not usable yet. */
  available: boolean;
  availableInPhase?: number;
  verify?: (cred: ResolvedCredential) => Promise<VerifyResult>;
}

function errorStatus(err: unknown): number | undefined {
  if (err instanceof Anthropic.APIError) return err.status;
  return (err as { status?: number }).status;
}

export const INTEGRATIONS: IntegrationDefinition[] = [
  {
    id: "anthropic",
    name: "Anthropic (Claude)",
    category: "IA",
    description: "Raisonnement, analyse de CV et rédaction des emails.",
    capabilities: ["Rédaction", "Analyse", "Outils", "Vision"],
    secretLabel: "Clé API",
    secretPlaceholder: "sk-ant-...",
    envSecret: "ANTHROPIC_API_KEY",
    fields: [],
    setup: [
      "Crée une clé sur console.anthropic.com > API Keys.",
      "Colle-la ici. Elle est chiffrée avant d'être enregistrée.",
    ],
    costNote: "Facturé à l'usage par Anthropic sur ton compte.",
    available: true,
    async verify(cred) {
      try {
        const models = await anthropicProvider.listModels(cred.secret!);
        return {
          status: "connected",
          message: `Clé valide. ${models.length} modèles disponibles.`,
          details: { models: models.slice(0, 6).map((m) => m.id) },
        };
      } catch (err) {
        const s = errorStatus(err);
        if (s === 401 || s === 403)
          return { status: "invalid_credentials", message: "Anthropic a refusé la clé." };
        return networkError(err, "Anthropic");
      }
    },
  },
  {
    id: "openai",
    name: "OpenAI",
    category: "IA",
    description: "Fournisseur IA alternatif. Optionnel.",
    capabilities: ["Rédaction", "Analyse", "Outils"],
    secretLabel: "Clé API",
    secretPlaceholder: "sk-...",
    envSecret: "OPENAI_API_KEY",
    fields: [],
    setup: ["Crée une clé sur platform.openai.com > API keys."],
    costNote: "Facturé à l'usage par OpenAI sur ton compte.",
    available: true,
    async verify(cred) {
      try {
        const models = await openaiProvider.listModels(cred.secret!);
        return { status: "connected", message: `Clé valide. ${models.length} modèles visibles.` };
      } catch (err) {
        const s = errorStatus(err);
        if (s === 401 || s === 403)
          return { status: "invalid_credentials", message: "OpenAI a refusé la clé." };
        return networkError(err, "OpenAI");
      }
    },
  },
  {
    id: "exa",
    name: "Exa",
    category: "Recherche",
    description: "Recherche d'entreprises, de personnes, de pages carrières et d'actualités.",
    capabilities: ["Entreprises", "Personnes", "Actualités", "Extraction de contenu"],
    secretLabel: "Clé API",
    secretPlaceholder: "exa_...",
    envSecret: "EXA_API_KEY",
    fields: [],
    setup: ["Crée une clé sur dashboard.exa.ai > API Keys."],
    costNote: "Le test de connexion lance 1 vraie recherche (1 résultat), donc consomme un peu de crédit.",
    available: true,
    async verify(cred) {
      try {
        await exaProvider.search(cred.secret!, { query: "AI startup Paris", numResults: 1 });
        return { status: "connected", message: "Clé valide. Recherche de test réussie." };
      } catch (err) {
        const s = errorStatus(err);
        if (s === 401 || s === 403)
          return { status: "invalid_credentials", message: "Exa a refusé la clé." };
        return networkError(err, "Exa");
      }
    },
  },
  {
    id: "openclaw",
    name: "OpenClaw",
    category: "Agents",
    description: "Orchestration des agents Career OS : un agent par action.",
    capabilities: ["Career Manager", "Sous-agents", "Skills", "Automatisations"],
    secretLabel: "Token du gateway",
    secretPlaceholder: "Token d'authentification du gateway",
    envSecret: "OPENCLAW_GATEWAY_TOKEN",
    fields: [
      {
        key: "gatewayUrl",
        label: "URL du gateway",
        placeholder: "http://127.0.0.1:18789",
        envVar: "OPENCLAW_GATEWAY_URL",
        defaultValue: "http://127.0.0.1:18789",
      },
    ],
    setup: [
      "Lance le gateway : openclaw daemon start (ou openclaw gateway).",
      "Active l'API HTTP : gateway.http.endpoints.chatCompletions.enabled = true.",
      "Récupère le token du gateway (openclaw dashboard l'utilise) et colle-le ici.",
      "Installe les agents Career OS : voir openclaw/README.md dans le repo.",
    ],
    costNote: "Ce token donne un accès opérateur complet à ton gateway. Garde le gateway en local (loopback).",
    available: true,
    async verify(cred) {
      return verifyOpenClaw({
        gatewayUrl: cred.config.gatewayUrl || "http://127.0.0.1:18789",
        token: cred.secret!,
      });
    },
  },
  {
    id: "gmail",
    name: "Gmail",
    category: "Email",
    description: "Création de brouillons de candidature et suivi des réponses via OAuth.",
    capabilities: ["Brouillons", "Pièces jointes", "Suivi des réponses"],
    secretLabel: "",
    secretPlaceholder: "",
    envSecret: "GOOGLE_CLIENT_SECRET",
    fields: [],
    setup: ["Arrive en Phase 4 (connexion OAuth Google)."],
    available: false,
    availableInPhase: 4,
  },
];

export function getIntegration(id: string) {
  return INTEGRATIONS.find((i) => i.id === id);
}
