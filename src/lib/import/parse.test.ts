import { describe, expect, it } from "vitest";
import { parseCsv } from "./parse";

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
    expect(parseCsv("a,b\n1,2")).toEqual([["a", "b"], ["1", "2"]]);
  });
});
