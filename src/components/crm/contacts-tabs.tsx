import { Tabs } from "@/components/ui/tabs";

/** Contacts has two views: the people, and the companies they belong to. */
export function ContactsTabs({ active }: { active: "people" | "companies" }) {
  return (
    <Tabs
      items={[
        { href: "/contacts", label: "Personnes", active: active === "people" },
        { href: "/companies", label: "Entreprises", active: active === "companies" },
      ]}
    />
  );
}
