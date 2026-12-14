"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { attempt, type ActionResult } from "@/lib/action-result";
import { requireUser } from "@/lib/auth/session";
import {
  createApplication,
  deleteApplication,
  importApplications,
  setApplicationStatus,
  updateApplicationNotes,
} from "@/lib/data/applications";
import { detectAppColumns, toAppRows } from "@/lib/import/applications";
import { isTrackingTable, parseSpreadsheet } from "@/lib/import/parse";
import { searchJobs, type JobHit } from "@/lib/outreach/discover";
import { STATUS_ORDER } from "@/lib/stats/labels";
import type { Status } from "@/lib/stats/funnel";

const statusSchema = z.enum(STATUS_ORDER as [Status, ...Status[]]);

function refresh() {
  for (const p of ["/", "/applications", "/spontaneous", "/companies"]) revalidatePath(p);
}

export async function setStatusAction(id: string, status: Status) {
  const user = await requireUser();
  await setApplicationStatus(user.id, z.uuid().parse(id), statusSchema.parse(status));
  refresh();
}

export async function deleteApplicationAction(id: string) {
  const user = await requireUser();
  await deleteApplication(user.id, z.uuid().parse(id));
  refresh();
}

const NewSchema = z.object({
  title: z.string().trim().min(1).max(200),
  companyName: z.string().trim().max(200),
  companyWebsite: z.string().trim().max(300),
  sourceUrl: z.union([z.literal(""), z.url({ protocol: /^https?$/ })]),
  source: z.string().trim().max(100),
  status: statusSchema,
  notes: z.string().max(5000),
  kind: z.enum(["job", "spontaneous"]),
});

export async function createApplicationAction(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = NewSchema.safeParse({
    title: form.get("title") ?? "",
    companyName: form.get("companyName") ?? "",
    companyWebsite: form.get("companyWebsite") ?? "",
    sourceUrl: form.get("sourceUrl") ?? "",
    source: form.get("source") ?? "",
    status: form.get("status") ?? "saved",
    notes: form.get("notes") ?? "",
    kind: form.get("kind") ?? "job",
  });
  if (!parsed.success) return { ok: false, message: "Intitulé requis, lien valide (https://…)." };
  return attempt(async () => {
    await createApplication(user.id, parsed.data);
    refresh();
    return "Candidature ajoutée.";
  });
}

export async function saveApplicationNotesAction(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  const user = await requireUser();
  await updateApplicationNotes(user.id, z.uuid().parse(form.get("id")), String(form.get("notes") ?? "").slice(0, 5000));
  refresh();
  return { ok: true, message: "Notes enregistrées." };
}

export type JobSearchState = { ok: boolean; message: string; hits: JobHit[]; query: string } | null;

export async function searchJobsAction(_prev: JobSearchState, form: FormData): Promise<JobSearchState> {
  const user = await requireUser();
  const query = String(form.get("query") ?? "")
    .trim()
    .slice(0, 300);
  if (!query) return { ok: false, message: "Décris l'offre que tu cherches.", hits: [], query };
  try {
    const hits = await searchJobs(user.id, query, 10);
    return { ok: true, message: `${hits.length} résultats.`, hits, query };
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : "Erreur.", hits: [], query };
  }
}

export async function importApplicationsAction(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  const user = await requireUser();
  return attempt(async () => {
    const file = form.get("file");
    if (!(file instanceof File) || file.size === 0) throw new Error("Choisis un fichier .xlsx ou .csv.");
    // A workbook may hold target lists too: take the tab that tracks applications.
    const sheet = await parseSpreadsheet(file, { prefer: isTrackingTable });
    const cols = detectAppColumns(sheet.headers);
    if (cols.company === undefined)
      throw new Error("Colonne « Entreprise » introuvable. Vérifie la première ligne du fichier.");
    const rows = toAppRows(sheet.rows, cols);
    if (rows.length === 0) throw new Error("Aucune ligne avec une entreprise et un poste.");
    const { created, duplicates } = await importApplications(user.id, rows);
    refresh();
    return `${created} candidature${created > 1 ? "s" : ""} importée${created > 1 ? "s" : ""}${duplicates ? `, ${duplicates} déjà présente${duplicates > 1 ? "s" : ""}` : ""}.`;
  });
}
