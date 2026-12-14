import {
  Bot,
  Building2,
  LayoutDashboard,
  type LucideIcon,
  Send,
  Settings,
  Sprout,
  UserRound,
  Users,
  Briefcase,
} from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Phase in which the module becomes functional (see docs/roadmap.md). */
  phase: number;
  purpose: string;
  upcoming: string[];
}

export const NAV: NavItem[] = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard, phase: 1, purpose: "", upcoming: [] },
  {
    href: "/applications",
    label: "Candidatures",
    icon: Briefcase,
    phase: 2,
    purpose: "Toutes les candidatures issues d'offres publiées.",
    upcoming: [
      "Ajout et édition des candidatures",
      "Vue Kanban et vue tableau",
      "Historique des statuts",
      "Import d'offres (Phase 5)",
    ],
  },
  {
    href: "/spontaneous",
    label: "Spontanées",
    icon: Send,
    phase: 3,
    purpose: "Prospection : trouver les entreprises et les bonnes personnes à contacter.",
    upcoming: [
      "Recherche d'entreprises via Exa",
      "Analyse d'entreprise par agent",
      "Recherche de contacts avec niveau de confiance",
      "Emails personnalisés et brouillons Gmail (Phase 4)",
    ],
  },
  {
    href: "/companies",
    label: "Entreprises",
    icon: Building2,
    phase: 1,
    purpose: "Ton CRM d'entreprises, sans doublons.",
    upcoming: ["Fiches entreprises", "Tags, favoris, notes", "Import / export CSV"],
  },
  {
    href: "/contacts",
    label: "Contacts",
    icon: Users,
    phase: 1,
    purpose: "Les personnes liées à tes candidatures, avec la source de chaque information.",
    upcoming: ["Fiches contacts", "Statut de l'email : à trouver, supposé, vérifié", "Historique des échanges"],
  },
  {
    href: "/profile",
    label: "Profil",
    icon: UserRound,
    phase: 1,
    purpose: "",
    upcoming: [],
  },
  {
    href: "/growth",
    label: "Croissance",
    icon: Sprout,
    phase: 7,
    purpose: "Objectifs, compétences à acquérir et roadmap.",
    upcoming: ["Objectifs court et long terme", "Analyse des compétences demandées", "Roadmap avec suivi"],
  },
  {
    href: "/assistant",
    label: "Assistant",
    icon: Bot,
    phase: 6,
    purpose: "Discuter avec Career Manager, ton agent OpenClaw principal.",
    upcoming: [
      "Conversations avec historique",
      "Actions proposées avec confirmation",
      "Résultats ouverts dans les modules",
    ],
  },
  { href: "/settings", label: "Paramètres", icon: Settings, phase: 1, purpose: "", upcoming: [] },
];
