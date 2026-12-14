import { eq } from "drizzle-orm";
import { PageHeader } from "@/components/layout/page-header";
import { ActionForm } from "@/components/ui/action-form";
import { requireUser } from "@/lib/auth/session";
import { listResumes } from "@/lib/data/resumes";
import { db, schema } from "@/lib/db";
import { uploadResumeAction } from "./actions";
import { ProfileForm, type ProfileValues } from "./profile-form";
import { ResumeList } from "./resume-list";

export default async function ProfilePage() {
  const user = await requireUser();
  const [[p], resumes] = await Promise.all([
    db.select().from(schema.profiles).where(eq(schema.profiles.userId, user.id)).limit(1),
    listResumes(user.id),
  ]);
  const values: ProfileValues = {
    headline: p?.headline ?? "",
    summary: p?.summary ?? "",
    background: p?.background ?? "",
    location: p?.location ?? "",
    phone: p?.phone ?? "",
    professionalEmail: p?.professionalEmail ?? "",
    linkedinUrl: p?.linkedinUrl ?? "",
    websiteUrl: p?.websiteUrl ?? "",
    availability: p?.availability ?? "",
    targetLocations: p?.targetLocations ?? [],
    targetRoles: p?.targetRoles ?? [],
    targetSectors: p?.targetSectors ?? [],
    skills: p?.skills ?? [],
    languages: p?.languages ?? [],
  };
  return (
    <>
      <PageHeader
        title={user.name || "Profil"}
        description="La base que Career OS utilise pour chercher et écrire à ta place. Rien n'est inventé au-delà de ce que tu mets ici et dans ton CV."
      />
      <section id="cv" className="mb-2 grid max-w-4xl gap-x-10 gap-y-4 py-2 md:grid-cols-[200px_1fr]">
        <div>
          <h2 className="text-sm font-medium">CV</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            PDF, 5 Mo max. Stocké sur ton serveur, jamais modifié. Le CV par défaut est joint aux brouillons.
          </p>
        </div>
        <div className="space-y-3">
          <ResumeList
            items={resumes.map((r) => ({
              id: r.id,
              label: r.label,
              sizeKb: Math.round(r.sizeBytes / 1024),
              isDefault: r.isDefault,
              chars: r.extractedText?.length ?? 0,
              preview: r.extractedText?.slice(0, 3000) ?? "",
            }))}
          />
          <ActionForm
            action={uploadResumeAction}
            submit="Ajouter le CV"
            pendingLabel="Lecture du PDF…"
            className="flex items-end gap-3 space-y-0"
          >
            <input
              type="file"
              name="file"
              accept="application/pdf"
              aria-label="Fichier PDF du CV"
              className="text-sm file:mr-3 file:rounded-md file:border file:border-border file:bg-surface file:px-3 file:py-1.5 file:text-sm"
            />
          </ActionForm>
        </div>
      </section>
      <ProfileForm values={values} />
    </>
  );
}
