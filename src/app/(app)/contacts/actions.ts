"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { classifyForUser, importContacts } from "@/lib/data/crm";
import {
  detectColumns,
  IMPORT_FIELDS,
  toImportRows,
  type ColumnMapping,
  type ImportRow,
  type RowVerdict,
} from "@/lib/import/mapping";
import { parseSpreadsheet } from "@/lib/import/parse";

const fieldKeys = IMPORT_FIELDS.map((f) => f.key) as [string, ...string[]];
const MappingSchema = z.record(z.enum(fieldKeys), z.number().int().min(0).max(200));

export interface ImportAnalysis {
  ok: true;
  fileName: string;
  headers: string[];
  mapping: ColumnMapping;
  rows: (ImportRow & { verdict: RowVerdict })[];
  counts: { new: number; duplicate: number; invalid: number };
}

export type ImportResponse = ImportAnalysis | { ok: false; message: string };

async function readForm(form: FormData) {
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) throw new Error("Choisis un fichier .xlsx ou .csv.");
  const sheet = await parseSpreadsheet(file);
  const rawMapping = form.get("mapping");
  const mapping: ColumnMapping = rawMapping
    ? (MappingSchema.parse(JSON.parse(String(rawMapping))) as ColumnMapping)
    : detectColumns(sheet.headers);
  return { file, sheet, mapping, rows: toImportRows(sheet.rows, mapping) };
}

export async function analyzeImportAction(form: FormData): Promise<ImportResponse> {
  const user = await requireUser();
  try {
    const { file, sheet, mapping, rows } = await readForm(form);
    const verdicts = await classifyForUser(user.id, rows);
    const counts = { new: 0, duplicate: 0, invalid: 0 };
    verdicts.forEach((v) => counts[v.status]++);
    return {
      ok: true,
      fileName: file.name,
      headers: sheet.headers,
      mapping,
      rows: rows.map((r, i) => ({ ...r, verdict: verdicts[i] })),
      counts,
    };
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : "Fichier illisible." };
  }
}

export async function commitImportAction(form: FormData) {
  const user = await requireUser();
  try {
    const { file, rows } = await readForm(form);
    const result = await importContacts(user.id, rows, `Import : ${file.name.slice(0, 80)}`);
    revalidatePath("/contacts");
    revalidatePath("/companies");
    revalidatePath("/");
    return { ok: true as const, ...result };
  } catch (err) {
    return { ok: false as const, message: err instanceof Error ? err.message : "Import impossible." };
  }
}
