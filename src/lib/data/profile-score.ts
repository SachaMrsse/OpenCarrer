// How ready the profile is for Robin to write on the user's behalf. Pure: unit tested.

export interface ProfileCheckInput {
  headline: string;
  summary: string;
  background: string;
  phone: string;
  linkedinUrl: string;
  targetRoles: string[];
  targetSectors: string[];
  targetLocations: string[];
  skills: string[];
  languages: string[];
  resumes: number;
}

export interface ProfileCheck {
  id: string;
  label: string;
  why: string;
  anchor: string;
  done: boolean;
  weight: number;
}

export function profileChecks(p: ProfileCheckInput): ProfileCheck[] {
  return [
    {
      id: "cv",
      label: "Ton CV",
      why: "Joint à chaque mail. Sans lui, rien ne part.",
      anchor: "cv",
      done: p.resumes > 0,
      weight: 3,
    },
    {
      id: "background",
      label: "Parcours détaillé",
      why: "L'IA écrit l'accroche à partir de ça. Vise 10 lignes avec des chiffres.",
      anchor: "parcours",
      done: p.background.trim().length >= 300,
      weight: 3,
    },
    {
      id: "roles",
      label: "Postes visés",
      why: "Guide la recherche d'offres et d'entreprises.",
      anchor: "recherche",
      done: p.targetRoles.length > 0,
      weight: 2,
    },
    {
      id: "places",
      label: "Destinations",
      why: "Décide la langue du mail (FR ou EN) et où chercher.",
      anchor: "recherche",
      done: p.targetLocations.length > 0,
      weight: 2,
    },
    {
      id: "sectors",
      label: "Secteurs",
      why: "Pour découvrir les bonnes entreprises.",
      anchor: "recherche",
      done: p.targetSectors.length > 0,
      weight: 1,
    },
    {
      id: "headline",
      label: "Titre",
      why: "La ligne sous ton nom dans la signature.",
      anchor: "identite",
      done: p.headline.trim().length > 0,
      weight: 1,
    },
    {
      id: "linkedin",
      label: "LinkedIn",
      why: "Le recruteur clique dessus avant de répondre.",
      anchor: "identite",
      done: p.linkedinUrl.length > 0,
      weight: 1,
    },
    {
      id: "phone",
      label: "Téléphone",
      why: "Pour qu'on puisse t'appeler tout de suite.",
      anchor: "identite",
      done: p.phone.trim().length > 0,
      weight: 1,
    },
    {
      id: "summary",
      label: "Présentation",
      why: "2 à 3 phrases que l'IA peut reprendre.",
      anchor: "presentation",
      done: p.summary.trim().length >= 80,
      weight: 1,
    },
    {
      id: "skills",
      label: "Compétences et langues",
      why: "Pour matcher les offres.",
      anchor: "competences",
      done: p.skills.length > 0 && p.languages.length > 0,
      weight: 1,
    },
  ];
}

export function profileScore(checks: ProfileCheck[]): number {
  const total = checks.reduce((s, c) => s + c.weight, 0);
  const done = checks.filter((c) => c.done).reduce((s, c) => s + c.weight, 0);
  return Math.round((done / total) * 100);
}
