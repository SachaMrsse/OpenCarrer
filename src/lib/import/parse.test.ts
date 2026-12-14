import ExcelJS from "exceljs";
import { describe, expect, it } from "vitest";
import { mergeTables, parseCsv, parseSpreadsheet } from "./parse";

describe("parseSpreadsheet (xlsx)", () => {
  it("keeps columns after an empty column and reads rich-text hyperlinks", async () => {
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet("S");
    ws.getCell("A1").value = "Nom";
    ws.getCell("C1").value = "Poste";
    ws.getCell("D1").value = "Email";
    ws.getCell("A2").value = {
      text: { richText: [{ text: "Jane " }, { text: "Doe" }] },
      hyperlink: "https://x.io",
    } as never;
    ws.getCell("C2").value = "CTO";
    ws.getCell("D2").value = "jane@acme.fr";
    const file = new File([Buffer.from(await wb.xlsx.writeBuffer())], "t.xlsx");
    const sheet = await parseSpreadsheet(file);
    // "Onglet" (the tab name) is appended to every table.
    expect(sheet.headers).toEqual(["Nom", "", "Poste", "Email", "Onglet"]);
    expect(sheet.rows[0]).toEqual(["Jane Doe", "", "CTO", "jane@acme.fr", "S"]);
  });
});

describe("parseCsv", () => {
  it("handles French semicolon exports, quotes and BOM", () => {
    const csv = '﻿Nom;Email;Notes\r\n"Doe, Jane";jane@acme.fr;"dit ""bonjour"""\r\n\r\nSmith;;\r\n';
    expect(parseCsv(csv)).toEqual([
      ["Nom", "Email", "Notes"],
      ["Doe, Jane", "jane@acme.fr", 'dit "bonjour"'],
      ["Smith", "", ""],
    ]);
  });

  it("handles comma-separated files", () => {
    expect(parseCsv("a,b\n1,2")).toEqual([
      ["a", "b"],
      ["1", "2"],
    ]);
  });
});

describe("findTable / mergeTables", () => {
  it("skips a title row and stacks tabs by header name", async () => {
    const { findTable, mergeTables } = await import("./parse");
    const a = findTable([["Émergentes"], ["Entreprise", "Ville"], ["Kyutai", "Paris"]])!;
    const b = findTable([
      ["Ville", "Entreprise", "Score"],
      ["Bordeaux", "Tehtris", "8"],
    ])!;
    expect(a.headers).toEqual(["Entreprise", "Ville"]);
    const m = mergeTables([a, b]);
    expect(m.headers).toEqual(["Entreprise", "Ville", "Score"]);
    expect(m.rows).toEqual([
      ["Kyutai", "Paris", ""],
      ["Tehtris", "Bordeaux", "8"],
    ]);
  });
});

describe("mergeTables, columns with different names", () => {
  it("aligns columns that mean the same field", () => {
    const m = mergeTables([
      { headers: ["Entreprise", "Mail", "Fiabilité du mail"], rows: [["A", "a@a.fr", "Probable"]] },
      { headers: ["Entreprise", "Mail", "Fiabilite"], rows: [["B", "b@b.fr", "Publié"]] },
    ]);
    expect(m.headers).toEqual(["Entreprise", "Mail", "Fiabilité du mail"]);
    expect(m.rows[1]).toEqual(["B", "b@b.fr", "Publié"]);
  });
});
