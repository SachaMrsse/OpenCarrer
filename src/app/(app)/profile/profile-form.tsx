"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { TagInput } from "@/components/ui/tag-input";
import { cn } from "@/lib/utils";
import { saveProfileAction } from "./actions";

export interface ProfileValues {
  headline: string;
  summary: string;
  background: string;
  location: string;
  phone: string;
  professionalEmail: string;
  linkedinUrl: string;
  websiteUrl: string;
  availability: string;
  targetLocations: string[];
  targetRoles: string[];
  targetSectors: string[];
  skills: string[];
  languages: string[];
}

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-x-10 gap-y-4 border-t border-border py-8 md:grid-cols-[200px_1fr]">
      <div>
        <h2 className="text-sm font-medium">{title}</h2>
        {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
    </section>
  );
}

function Field({
  label,
  htmlFor,
  wide,
  children,
}: {
  label: string;
  htmlFor: string;
  wide?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("space-y-1.5", wide && "sm:col-span-2")}>
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
    </div>
  );
}

export function ProfileForm({ values: v }: { values: ProfileValues }) {
  const [state, action, pending] = useActionState(saveProfileAction, null);
  return (
    <form action={action} className="max-w-4xl">
      <Section title="Identité" hint="Utilisée dans la signature des emails.">
        <Field label="Titre" htmlFor="headline" wide>
          <Input id="headline" name="headline" defaultValue={v.headline} />
        </Field>
        <Field label="Où tu es aujourd'hui" htmlFor="location">
          <Input id="location" name="location" defaultValue={v.location} />
        </Field>
        <Field label="Téléphone" htmlFor="phone">
          <Input id="phone" name="phone" defaultValue={v.phone} />
        </Field>
        <Field label="Email professionnel" htmlFor="professionalEmail">
          <Input id="professionalEmail" name="professionalEmail" type="email" defaultValue={v.professionalEmail} />
        </Field>
        <Field label="LinkedIn" htmlFor="linkedinUrl">
          <Input
            id="linkedinUrl"
            name="linkedinUrl"
            defaultValue={v.linkedinUrl}
            placeholder="https://www.linkedin.com/in/..."
          />
        </Field>
        <Field label="Site / portfolio" htmlFor="websiteUrl" wide>
          <Input id="websiteUrl" name="websiteUrl" defaultValue={v.websiteUrl} placeholder="https://..." />
        </Field>
      </Section>

      <Section
        title="Ce que tu cherches"
        hint="Guide la découverte d'entreprises, d'offres et le ton des emails. Entrée pour ajouter."
      >
        <Field label="Destinations possibles" htmlFor="targetLocations" wide>
          <TagInput
            id="targetLocations"
            name="targetLocations"
            defaultValue={v.targetLocations}
            placeholder="Paris, Londres, Remote…"
          />
        </Field>
        <Field label="Postes visés" htmlFor="targetRoles" wide>
          <TagInput id="targetRoles" name="targetRoles" defaultValue={v.targetRoles} />
        </Field>
        <Field label="Secteurs" htmlFor="targetSectors" wide>
          <TagInput id="targetSectors" name="targetSectors" defaultValue={v.targetSectors} />
        </Field>
        <Field label="Disponibilité" htmlFor="availability" wide>
          <Input id="availability" name="availability" defaultValue={v.availability} />
        </Field>
      </Section>

      <Section title="Compétences et langues">
        <Field label="Compétences" htmlFor="skills" wide>
          <TagInput id="skills" name="skills" defaultValue={v.skills} />
        </Field>
        <Field label="Langues" htmlFor="languages" wide>
          <TagInput id="languages" name="languages" defaultValue={v.languages} />
        </Field>
      </Section>

      <Section
        title="Présentation"
        hint="Quelques lignes que l'IA peut reprendre. Elle n'ajoute rien qui n'y soit pas."
      >
        <div className="sm:col-span-2">
          <Textarea id="summary" name="summary" aria-label="Présentation" rows={6} defaultValue={v.summary} />
        </div>
      </Section>

      <Section
        title="Parcours détaillé"
        hint="Expériences, projets, formation, avec les chiffres exacts. L'IA s'appuie dessus pour les CV, lettres et emails ciblés, sans relire ton PDF à chaque fois."
      >
        <div className="sm:col-span-2">
          <Textarea
            id="background"
            name="background"
            aria-label="Parcours détaillé"
            rows={18}
            defaultValue={v.background}
            className="font-mono text-xs"
          />
        </div>
      </Section>

      <div className="sticky bottom-0 flex items-center gap-3 border-t border-border bg-background/90 py-4 backdrop-blur">
        <Button type="submit" variant="primary" size="sm" disabled={pending}>
          {pending ? "Enregistrement…" : "Enregistrer le profil"}
        </Button>
        {state && !pending && (
          <span role="status" className={cn("text-xs", state.ok ? "text-success" : "text-danger")}>
            {state.message}
          </span>
        )}
      </div>
    </form>
  );
}
