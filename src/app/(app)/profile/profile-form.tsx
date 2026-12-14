"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { saveProfileAction } from "./actions";

type Values = Record<string, string>;

const FIELDS: { name: string; label: string; placeholder?: string; type?: string }[] = [
  { name: "headline", label: "Titre", placeholder: "Étudiant·e en data science, à la recherche d'un stage" },
  { name: "location", label: "Localisation", placeholder: "Paris" },
  { name: "professionalEmail", label: "Email professionnel", type: "email" },
  { name: "linkedinUrl", label: "LinkedIn", placeholder: "https://www.linkedin.com/in/..." },
  { name: "websiteUrl", label: "Site / portfolio", placeholder: "https://..." },
  {
    name: "targetRoles",
    label: "Postes recherchés (séparés par des virgules)",
    placeholder: "Data Scientist, ML Engineer",
  },
  { name: "targetSectors", label: "Secteurs ciblés (séparés par des virgules)", placeholder: "IA, Climat, Santé" },
  { name: "availability", label: "Disponibilité", placeholder: "Stage de 6 mois à partir de mars" },
];

export function ProfileForm({ values }: { values: Values }) {
  const [state, action, pending] = useActionState(saveProfileAction, null);
  return (
    <form action={action} className="grid max-w-2xl gap-4">
      {FIELDS.map((f) => (
        <div key={f.name} className="space-y-1.5">
          <Label htmlFor={f.name}>{f.label}</Label>
          <Input
            id={f.name}
            name={f.name}
            type={f.type ?? "text"}
            defaultValue={values[f.name] ?? ""}
            placeholder={f.placeholder}
          />
        </div>
      ))}
      <div className="space-y-1.5">
        <Label htmlFor="summary">Présentation</Label>
        <textarea
          id="summary"
          name="summary"
          rows={5}
          defaultValue={values.summary ?? ""}
          className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
        />
      </div>
      <div className="flex items-center gap-3">
        <Button type="submit" variant="primary" size="sm" disabled={pending}>
          Enregistrer
        </Button>
        {state && <span className={cn("text-xs", state.ok ? "text-success" : "text-danger")}>{state.message}</span>}
      </div>
    </form>
  );
}
