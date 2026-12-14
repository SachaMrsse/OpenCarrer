"use client";

import { FileSpreadsheet, Upload } from "lucide-react";
import { useRef, useState, useTransition } from "react";
import { analyzeImportAction, commitImportAction, type ImportAnalysis } from "@/app/(app)/contacts/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { IMPORT_FIELDS, type ColumnMapping, type ImportField } from "@/lib/import/mapping";
import { cn } from "@/lib/utils";

export function ImportPanel({ onDone }: { onDone?: () => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [analysis, setAnalysis] = useState<ImportAnalysis | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [dragging, setDragging] = useState(false);
  const [pending, start] = useTransition();

  function analyze(f: File, mapping?: ColumnMapping) {
    setMessage(null);
    const fd = new FormData();
    fd.set("file", f);
    if (mapping) fd.set("mapping", JSON.stringify(mapping));
    start(async () => {
      const res = await analyzeImportAction(fd);
      if (res.ok) setAnalysis(res);
      else {
        setAnalysis(null);
        setMessage({ ok: false, text: res.message });
      }
    });
  }

  function pick(f: File | undefined) {
    if (!f) return;
    setFile(f);
    analyze(f);
  }

  function remap(field: ImportField, value: string) {
    if (!file || !analysis) return;
    const mapping = { ...analysis.mapping };
    if (value === "") delete mapping[field];
    else mapping[field] = Number(value);
    analyze(file, mapping);
  }

  function commit() {
    if (!file || !analysis) return;
    const fd = new FormData();
    fd.set("file", file);
    fd.set("mapping", JSON.stringify(analysis.mapping));
    start(async () => {
      const res = await commitImportAction(fd);
      if (!res.ok) return setMessage({ ok: false, text: res.message });
      setMessage({
        ok: true,
        text: `${res.contactsCreated} contacts et ${res.companiesCreated} entreprises ajoutés. ${res.duplicates} doublons ignorés.`,
      });
      setAnalysis(null);
      setFile(null);
      onDone?.();
    });
  }

  return (
    <div className="rounded-lg border border-border bg-surface p-5">
      {!analysis && (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            pick(e.dataTransfer.files[0]);
          }}
          className={cn(
            "flex w-full flex-col items-center gap-2 rounded-md border border-dashed border-border px-6 py-10 text-center transition-colors",
            dragging ? "border-primary bg-primary/5" : "hover:bg-muted/50",
          )}
        >
          <Upload className="size-5 text-muted-foreground" strokeWidth={1.75} />
          <span className="text-sm font-medium">{pending ? "Lecture du fichier…" : "Dépose ton fichier Excel ou CSV"}</span>
          <span className="text-xs text-muted-foreground">
            .xlsx ou .csv, 5 Mo max. La première ligne doit contenir les noms de colonnes.
          </span>
        </button>
      )}
      <input
        ref={inputRef}
        type="file"
        accept=".xlsx,.csv"
        className="hidden"
        onChange={(e) => pick(e.target.files?.[0])}
      />

      {analysis && (
        <div className="space-y-5">
          <div className="flex items-center justify-between gap-4">
            <p className="flex items-center gap-2 text-sm font-medium">
              <FileSpreadsheet className="size-4 text-muted-foreground" strokeWidth={1.75} />
              {analysis.fileName}
            </p>
            <div className="flex gap-2 text-xs">
              <Badge tone="success">{analysis.counts.new} nouveaux</Badge>
              <Badge tone="neutral">{analysis.counts.duplicate} déjà connus</Badge>
              {analysis.counts.invalid > 0 && <Badge tone="danger">{analysis.counts.invalid} incomplets</Badge>}
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-medium text-muted-foreground">
              Colonnes détectées. Corrige si besoin.
            </p>
            <div className="grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-3">
              {IMPORT_FIELDS.map((f) => (
                <label key={f.key} className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-muted-foreground">{f.label}</span>
                  <select
                    value={analysis.mapping[f.key] ?? ""}
                    onChange={(e) => remap(f.key, e.target.value)}
                    disabled={pending}
                    className="h-7 w-36 truncate rounded border border-border bg-surface px-1.5 text-xs"
                  >
                    <option value="">—</option>
                    {analysis.headers.map((h, i) => (
                      <option key={i} value={i}>
                        {h || `Colonne ${i + 1}`}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
          </div>

          <div className="max-h-80 overflow-auto rounded-md border border-border">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 bg-muted text-muted-foreground">
                <tr>
                  {["Ligne", "Nom", "Email", "Poste", "Entreprise", "Statut"].map((h) => (
                    <th key={h} className="px-3 py-2 font-medium">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {analysis.rows.slice(0, 200).map((r) => (
                  <tr key={r.line} className={cn(r.verdict.status !== "new" && "text-muted-foreground")}>
                    <td className="px-3 py-1.5 tabular-nums">{r.line}</td>
                    <td className="px-3 py-1.5">{r.fullName || "—"}</td>
                    <td className="px-3 py-1.5">{r.email ?? "—"}</td>
                    <td className="px-3 py-1.5">{r.title ?? "—"}</td>
                    <td className="px-3 py-1.5">{r.company ?? r.companyDomain ?? "—"}</td>
                    <td className="px-3 py-1.5">
                      {r.verdict.status === "new" ? (
                        <span className="text-success">Nouveau</span>
                      ) : (
                        r.verdict.reason
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {analysis.rows.length > 200 && (
            <p className="text-xs text-muted-foreground">Aperçu des 200 premières lignes sur {analysis.rows.length}.</p>
          )}

          <div className="flex items-center gap-2">
            <Button variant="primary" size="sm" onClick={commit} disabled={pending || analysis.counts.new === 0}>
              {pending ? "Import…" : `Importer ${analysis.counts.new} contacts`}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              disabled={pending}
              onClick={() => {
                setAnalysis(null);
                setFile(null);
              }}
            >
              Changer de fichier
            </Button>
          </div>
        </div>
      )}

      {message && <p className={cn("mt-3 text-sm", message.ok ? "text-success" : "text-danger")}>{message.text}</p>}
    </div>
  );
}
