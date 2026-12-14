import "server-only";
import ExcelJS from "exceljs";

export const MAX_IMPORT_BYTES = 5 * 1024 * 1024;
export const MAX_IMPORT_ROWS = 5000;

export interface Sheet {
  headers: string[];
  rows: string[][];
}

function cellText(value: ExcelJS.CellValue): string {
  if (value === null || value === undefined) return "";
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  if (typeof value === "object") {
    // hyperlink: its text can itself be rich text
    if ("text" in value && value.text !== undefined) return cellText(value.text as ExcelJS.CellValue);
    if ("hyperlink" in value) return String(value.hyperlink);
    if ("richText" in value) return value.richText.map((r) => r.text).join("");
    if ("result" in value) return cellText(value.result as ExcelJS.CellValue); // formula
    if ("error" in value) return "";
  }
  return String(value);
}

async function parseXlsx(buffer: Buffer): Promise<string[][]> {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buffer as unknown as ArrayBuffer);
  const ws = wb.worksheets.find((w) => w.actualRowCount > 0);
  if (!ws) return [];
  const out: string[][] = [];
  ws.eachRow({ includeEmpty: false }, (row) => {
    const values: string[] = [];
    // columnCount is the index of the last used column (actualColumnCount skips empty ones).
    for (let c = 1; c <= ws.columnCount; c++) values.push(cellText(row.getCell(c).value).trim());
    out.push(values);
  });
  return out;
}

/** Minimal RFC 4180 CSV parser. Detects ";" (French Excel exports) or ",". */
export function parseCsv(text: string): string[][] {
  const clean = text.replace(/^﻿/, "");
  const firstLine = clean.split(/\r?\n/, 1)[0] ?? "";
  const delim = (firstLine.match(/;/g)?.length ?? 0) > (firstLine.match(/,/g)?.length ?? 0) ? ";" : ",";
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (quoted) {
      if (ch === '"' && clean[i + 1] === '"') {
        field += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === delim) {
      row.push(field.trim());
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && clean[i + 1] === "\n") i++;
      row.push(field.trim());
      if (row.some((v) => v)) rows.push(row);
      row = [];
      field = "";
    } else field += ch;
  }
  row.push(field.trim());
  if (row.some((v) => v)) rows.push(row);
  return rows;
}

export async function parseSpreadsheet(file: File): Promise<Sheet> {
  if (file.size > MAX_IMPORT_BYTES) throw new Error("Fichier trop gros (5 Mo maximum).");
  const name = file.name.toLowerCase();
  const buffer = Buffer.from(await file.arrayBuffer());
  let all: string[][];
  if (name.endsWith(".xlsx")) all = await parseXlsx(buffer);
  else if (name.endsWith(".csv") || name.endsWith(".txt")) all = parseCsv(buffer.toString("utf8"));
  else
    throw new Error(
      "Format non supporté. Utilise un fichier .xlsx ou .csv (les .xls anciens : réenregistre en .xlsx).",
    );
  if (all.length < 2)
    throw new Error("Le fichier doit contenir une ligne d'en-têtes et au moins une ligne de données.");
  const [headers, ...rows] = all;
  if (rows.length > MAX_IMPORT_ROWS) throw new Error(`Trop de lignes (${MAX_IMPORT_ROWS} maximum).`);
  return { headers, rows };
}
