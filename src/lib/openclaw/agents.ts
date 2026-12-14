// "One agent = one action". Each Career OS action is routed to a dedicated
// OpenClaw agent through the gateway (model: "openclaw/<agentId>").
// Agent definitions and skills live in /openclaw in this repo.

export interface AgentAction {
  /** Stable action id used inside Career OS. */
  action: string;
  /** OpenClaw agent id (must exist in the user's gateway). */
  agentId: string;
  label: string;
  description: string;
  /** True when the action has an external effect and needs explicit approval. */
  requiresApproval: boolean;
  /** Development phase in which the action becomes usable in the app. */
  phase: number;
}

export const AGENT_ACTIONS: AgentAction[] = [
  {
    action: "assistant.chat",
    agentId: "careeros-manager",
    label: "Career Manager",
    description: "Comprend tes demandes, lit tes données et délègue aux autres agents.",
    requiresApproval: false,
    phase: 6,
  },
  {
    action: "companies.discover",
    agentId: "careeros-research",
    label: "Research Agent",
    description: "Trouve des entreprises qui correspondent à des critères (secteur, taille, lieu).",
    requiresApproval: false,
    phase: 3,
  },
  {
    action: "companies.analyze",
    agentId: "careeros-intel",
    label: "Company Intelligence",
    description:
      "Analyse une entreprise (produits, actualités, besoins) pour trouver une vraie raison de la contacter.",
    requiresApproval: false,
    phase: 3,
  },
  {
    action: "contacts.discover",
    agentId: "careeros-contacts",
    label: "Contact Discovery",
    description: "Identifie RH, CTO, fondateurs. Ne marque jamais un email supposé comme vérifié.",
    requiresApproval: false,
    phase: 3,
  },
  {
    action: "outreach.draft",
    agentId: "careeros-outreach",
    label: "Email Outreach",
    description:
      "Rédige une candidature spontanée personnalisée et prépare un brouillon Gmail. Jamais d'envoi sans ton accord.",
    requiresApproval: true,
    phase: 4,
  },
  {
    action: "jobs.match",
    agentId: "careeros-jobs",
    label: "Job Application",
    description: "Analyse des offres, calcule un score de pertinence et prépare la candidature.",
    requiresApproval: true,
    phase: 5,
  },
  {
    action: "profile.review",
    agentId: "careeros-cv",
    label: "CV & LinkedIn",
    description: "Analyse ton CV et ton LinkedIn, propose des améliorations. Ne modifie jamais l'original.",
    requiresApproval: true,
    phase: 7,
  },
  {
    action: "growth.plan",
    agentId: "careeros-growth",
    label: "Career Growth",
    description: "Compare tes objectifs aux offres et propose compétences, projets et ressources.",
    requiresApproval: false,
    phase: 7,
  },
  {
    action: "followup.plan",
    agentId: "careeros-followup",
    label: "Follow-up",
    description: "Repère les candidatures sans réponse et propose des relances.",
    requiresApproval: true,
    phase: 4,
  },
];
