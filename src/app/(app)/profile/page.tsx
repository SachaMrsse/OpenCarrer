import { eq } from "drizzle-orm";
import { PageHeader } from "@/components/layout/page-header";
import { requireUser } from "@/lib/auth/session";
import { db, schema } from "@/lib/db";
import { ProfileForm } from "./profile-form";

export default async function ProfilePage() {
  const user = await requireUser();
  const [p] = await db.select().from(schema.profiles).where(eq(schema.profiles.userId, user.id)).limit(1);
  const values: Record<string, string> = {
    headline: p?.headline ?? "",
    summary: p?.summary ?? "",
    location: p?.location ?? "",
    professionalEmail: p?.professionalEmail ?? "",
    linkedinUrl: p?.linkedinUrl ?? "",
    websiteUrl: p?.websiteUrl ?? "",
    targetRoles: (p?.targetRoles ?? []).join(", "),
    targetSectors: (p?.targetSectors ?? []).join(", "),
    availability: p?.availability ?? "",
  };
  return (
    <>
      <PageHeader
        title="Profil"
        description="La base que les agents utilisent pour personnaliser leurs recherches et leurs emails. CV, expériences et compétences arrivent en Phase 7."
      />
      <ProfileForm values={values} />
    </>
  );
}
