import "server-only";
import ExcelJS from "exceljs";
import { detectColumns, normalizeHeader } from "./mapping";

export const MAX_IMPORT_BYTES = 5 * 1024 * 1024;
export const MAX_IMPORT_ROWS = 5000;

export interface Sheet {
  headers: string[];
  rows: string[][];
  /** Workbook tabs holding a list, and whether they were read. */
  tabs?: { name: string; rows: number; included: boolean }[];
}

// Tabs that track applications to job offers, not target companies.
const OFFER_COLUMN = /lien.*offre|job (url|link)/;

/** True for a table that tracks applications (it has a link-to-offer column). */
export const isTrackingTable = (headers: string[]) => headers.some((h) => OFFER_COLUMN.test(normalizeHeader(h)));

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

/** Every non-empty sheet of the workbook, as rows of text. */
async function parseXlsx(buffer: Buffer): Promise<{ name: string; rows: string[][] }[]> {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buffer as unknown as ArrayBuffer);
  return wb.worksheets
    .filter((w) => w.actualRowCount > 0)
    .map((ws) => {
      const out: string[][] = [];
      ws.eachRow({ includeEmpty: false }, (row) => {
        const values: string[] = [];
        // columnCount is the index of the last used column (actualColumnCount skips empty ones).
        for (let c = 1; c <= ws.columnCount; c++) values.push(cellText(row.getCell(c).value).trim());
        out.push(values);
      });
      return { name: ws.name, rows: out };
    });
}

/**
 * Finds the header row (a title or a blank line may come first): the first of the
 * first 10 rows where a company, a name or an email column is recognized.
 */
export function findTable(rows: string[][]): Sheet | null {
  for (let i = 0; i < Math.min(10, rows.length); i++) {
    const m = detectColumns(rows[i]);
    const key = [m.company, m.email, m.fullName, m.lastName].filter((x) => x !== undefined) as number[];
    // A real list has at least two known columns with short headers (not a sentence or a summary tab).
    const known = Object.values(m).filter((c) => (rows[i][c as number] ?? "").length <= 40);
    if (key.length > 0 && known.length >= 2) {
      // Rows where every key column is empty are layout (formulas, spacing), not data.
      const data = rows.slice(i + 1).filter((r) => key.some((c) => (r[c] ?? "").trim()));
      return { headers: rows[i], rows: data };
    }
  }
  return null;
}

/** Adds an "Onglet" column: the tab name often says what the rows are ("Spontanées émergentes"). */
function withTab(table: Sheet | null, tab: string): Sheet | null {
  if (!table || table.headers.some((h) => normalizeHeader(h) === "onglet")) return table;
  return { headers: [...table.headers, "Onglet"], rows: table.rows.map((r) => [...r, tab]) };
}

/** Stacks several tables into one, aligning columns by header name. */
export function mergeTables(tables: Sheet[]): Sheet {
  // Columns are aligned by meaning when CarIn recognizes them ("Fiabilite" and "Fiabilité du mail"
  // are the same field), otherwise by header name.
  const keyOf = (t: Sheet) => {
    const fields = new Map(Object.entries(detectColumns(t.headers)).map(([f, i]) => [i as number, `field:${f}`]));
    return (h: string, i: number) => fields.get(i) ?? normalizeHeader(h);
  };
  const first = keyOf(tables[0]);
  const headers = [...tables[0].headers];
  const index = new Map(headers.map((h, i) => [first(h, i), i]));
  const rows: string[][] = [];
  for (const t of tables) {
    const keyFor = keyOf(t);
    const target = t.headers.map((h, i) => {
      const key = keyFor(h, i);
      if (!index.has(key)) {
        index.set(key, headers.length);
        headers.push(h);
      }
      return index.get(key)!;
    });
    for (const r of t.rows) {
      const out: string[] = [];
      r.forEach((v, i) => (out[target[i]] = v));
      rows.push(Array.from({ length: headers.length }, (_, i) => out[i] ?? ""));
    }
  }
  return { headers, rows: rows.map((r) => [...r, ...Array(headers.length - r.length).fill("")]) };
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

/**
 * Reads an .xlsx or .csv file. With allSheets, every tab that holds a table of
 * companies or people is read and stacked (summary tabs are skipped).
 */
export async function parseSpreadsheet(
  file: File,
  opts: { allSheets?: boolean; only?: string[]; prefer?: (headers: string[]) => boolean } = {},
): Promise<Sheet> {
  if (file.size > MAX_IMPORT_BYTES) throw new Error("Fichier trop gros (5 Mo maximum).");
  const name = file.name.toLowerCase();
  const buffer = Buffer.from(await file.arrayBuffer());
  let sheets: { name: string; rows: string[][] }[];
  if (name.endsWith(".xlsx")) sheets = await parseXlsx(buffer);
  else if (name.endsWith(".csv") || name.endsWith(".txt"))
    sheets = [{ name: file.name, rows: parseCsv(buffer.toString("utf8")) }];
  else
    throw new Error(
      "Format non supporté. Utilise un fichier .xlsx ou .csv (les .xls anciens : réenregistre en .xlsx).",
    );
  const found = sheets
    .map((s) => ({ name: s.name, table: withTab(findTable(s.rows), s.name) }))
    .filter((t): t is { name: string; table: Sheet } => t.table !== null && t.table.rows.length > 0);
  let sheet: Sheet;
  if (found.length === 0) {
    // Nothing recognized: fall back to "first row = headers" so the user can map columns by hand.
    const first = sheets.find((s) => s.rows.length >= 2)?.rows;
    if (!first) throw new Error("Le fichier doit contenir une ligne d'en-têtes et au moins une ligne de données.");
    sheet = { headers: first[0], rows: first.slice(1) };
  } else if (opts.allSheets) {
    const tabs = found.map((t) => ({
      name: t.name,
      rows: t.table.rows.length,
      included: opts.only
        ? opts.only.includes(t.name)
        : !t.table.headers.some((h) => OFFER_COLUMN.test(normalizeHeader(h))),
    }));
    const picked = found.filter((_, i) => tabs[i].included).map((t) => t.table);
    sheet = picked.length ? { ...mergeTables(picked), tabs } : { headers: found[0].table.headers, rows: [], tabs };
  } else sheet = (opts.prefer && found.find((t) => opts.prefer!(t.table.headers))?.table) || found[0].table;
  if (sheet.rows.length > MAX_IMPORT_ROWS) throw new Error(`Trop de lignes (${MAX_IMPORT_ROWS} maximum).`);
  return sheet;
}
