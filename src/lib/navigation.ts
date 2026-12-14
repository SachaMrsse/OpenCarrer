import {
  Bot,
  Briefcase,
  Compass,
  LayoutDashboard,
  type LucideIcon,
  Send,
  Settings,
  Sprout,
  UserRound,
  Users,
} from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Other routes that belong to this entry (e.g. /companies lives under Contacts). */
  match?: string[];
}

/** Main work area, in the order the user goes through it. */
export const NAV: NavItem[] = [
  { href: "/assistant", label: "Assistant", icon: Bot },
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/explore", label: "Explorer", icon: Compass },
  { href: "/applications", label: "Candidatures", icon: Briefcase },
  { href: "/spontaneous", label: "Spontanées", icon: Send },
  { href: "/contacts", label: "Contacts", icon: Users, match: ["/companies"] },
];

/** Account area, pinned to the bottom of the sidebar. */
export const ACCOUNT_NAV: NavItem[] = [
  { href: "/profile", label: "Profil", icon: UserRound },
  { href: "/settings", label: "Paramètres", icon: Settings },
];

/** Modules not built yet: reachable by URL only, with an honest placeholder. */
export interface UpcomingModule extends NavItem {
  purpose: string;
  upcoming: string[];
}

export const UPCOMING: UpcomingModule[] = [
  {
    href: "/growth",
    label: "Croissance",
    icon: Sprout,
    purpose: "Objectifs, compétences à acquérir et roadmap.",
    upcoming: ["Objectifs court et long terme", "Analyse des compétences demandées", "Roadmap avec suivi"],
  },
];
