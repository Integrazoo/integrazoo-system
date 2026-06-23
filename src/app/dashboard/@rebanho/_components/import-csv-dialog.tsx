"use client";

import { useRef, useState } from "react";
import { UploadCloud, FileText, Download, AlertTriangle, CheckCircle2, XCircle, SkipForward } from "lucide-react";
import { toast } from "sonner";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  BOVINE_CSV_COLUMNS,
  BOVINE_CSV_HEADER_ROW,
  UTF8_BOM,
  MAX_IMPORT_ROWS,
  parseCsv,
} from "@/lib/utils/bovine-csv";

interface ImportResult {
  summary: { totalRows: number; created: number; skipped: number; errors: number };
  skipped: { row: number; earTag: string; reason: string }[];
  errors: { row: number; earTag?: string; reason: string }[];
}

interface ImportCsvDialogProps {
  /** Called after a successful import so the parent can refresh the table. */
  onImported?: () => void;
}

const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB
const PREVIEW_ROWS = 8;

export function ImportCsvDialog({ onImported }: ImportCsvDialogProps) {
  const [open, setOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [fileName, setFileName] = useState<string | null>(null);
  const [csvText, setCsvText] = useState<string | null>(null);
  const [preview, setPreview] = useState<{ headers: string[]; rows: string[][]; total: number } | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);
  const [isImporting, setIsImporting] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);

  const reset = () => {
    setFileName(null);
    setCsvText(null);
    setPreview(null);
    setParseError(null);
    setResult(null);
    setIsImporting(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    if (!next) reset();
  };

  const downloadTemplate = () => {
    // Header + one illustrative example row so the format is unmistakable.
    const example = [
      "0001", "Mimosa", "fêmea", "Nelore", "ativo", "2022-03-15", "32",
      "Ferro A", "monta", "Exemplo - apague esta linha", "", "", "", "", "", "",
    ];
    const csv =
      UTF8_BOM +
      [BOVINE_CSV_HEADER_ROW, example]
        .map((r) => r.map((c) => (/[",\r\n]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c)).join(","))
        .join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "modelo_rebanho.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFile = async (file: File) => {
    setParseError(null);
    setResult(null);
    setPreview(null);
    setCsvText(null);
    setFileName(file.name);

    if (!/\.csv$/i.test(file.name)) {
      setParseError("Selecione um arquivo .csv.");
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setParseError("Arquivo muito grande (máximo 5 MB).");
      return;
    }

    let text: string;
    try {
      text = await file.text();
    } catch {
      setParseError("Não foi possível ler o arquivo.");
      return;
    }

    let matrix: string[][];
    try {
      matrix = parseCsv(text);
    } catch {
      setParseError("Arquivo CSV malformado. Verifique o conteúdo.");
      return;
    }

    if (matrix.length < 1) {
      setParseError("O arquivo está vazio.");
      return;
    }

    const headers = matrix[0].map((h) => h.trim());
    const dataRows = matrix.slice(1).filter((r) => r.some((c) => c.trim() !== ""));

    const lowerHeaders = headers.map((h) => h.toLowerCase());
    if (!lowerHeaders.includes("brinco")) {
      setParseError('Coluna "brinco" não encontrada. Baixe o modelo e use o mesmo cabeçalho.');
      return;
    }
    if (dataRows.length === 0) {
      setParseError("O arquivo não contém linhas de dados.");
      return;
    }
    if (dataRows.length > MAX_IMPORT_ROWS) {
      setParseError(`O arquivo excede o limite de ${MAX_IMPORT_ROWS} linhas.`);
      return;
    }

    setCsvText(text);
    setPreview({ headers, rows: dataRows.slice(0, PREVIEW_ROWS), total: dataRows.length });
  };

  const handleImport = async () => {
    if (!csvText) return;
    setIsImporting(true);
    try {
      const res = await fetch("/api/bovinos/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ csv: csvText }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Falha ao importar.");
      }
      setResult(data as ImportResult);
      const created = data.summary.created as number;
      if (created > 0) {
        toast.success(`${created} ${created === 1 ? "animal importado" : "animais importados"} com sucesso.`);
        onImported?.();
      } else {
        toast.info("Nenhum animal novo foi importado.");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao importar o rebanho.");
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-2">
          <UploadCloud className="h-4 w-4" />
          Importar CSV
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Importar rebanho via CSV</DialogTitle>
          <DialogDescription>
            Migre seus animais de uma planilha. Cada linha vira um animal. Brincos já
            existentes são ignorados — nenhum dado existente é sobrescrito.
          </DialogDescription>
        </DialogHeader>

        {/* Template + column help */}
        <div className="rounded-lg border bg-[#fafcfb] p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-medium text-[#1e3129]">Não sabe o formato?</p>
            <Button type="button" variant="outline" size="sm" className="gap-1.5" onClick={downloadTemplate}>
              <Download className="h-3.5 w-3.5" />
              Baixar modelo CSV
            </Button>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Colunas:{" "}
            <span className="font-mono">{BOVINE_CSV_COLUMNS.map((c) => c.header).join(", ")}</span>.{" "}
            Obrigatórias: <span className="font-semibold">brinco, sexo (macho/fêmea), raca</span>. Datas no formato{" "}
            <span className="font-mono">AAAA-MM-DD</span>.
          </p>
        </div>

        {/* File picker */}
        {!result && (
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full flex flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-border bg-white py-6 px-4 text-center transition-colors hover:border-[#008754] hover:bg-[#f7fdf9]"
            >
              <UploadCloud className="h-7 w-7 text-[#008754]" />
              <span className="text-sm font-medium text-[#1e3129]">
                {fileName ? "Trocar arquivo" : "Clique para selecionar um arquivo CSV"}
              </span>
              <span className="text-xs text-muted-foreground">Máximo 5 MB / {MAX_IMPORT_ROWS} linhas</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleFile(f);
              }}
            />

            {fileName && !parseError && (
              <div className="flex items-center gap-2 text-sm text-[#1e3129]">
                <FileText className="h-4 w-4 text-[#008754]" />
                <span className="font-medium">{fileName}</span>
                {preview && (
                  <span className="text-muted-foreground">— {preview.total} linha(s) de dados</span>
                )}
              </div>
            )}

            {parseError && (
              <div className="flex items-start gap-2 rounded-md border border-[#ffc5c5] bg-[#fff5f5] p-3 text-sm text-[#b3261e]">
                <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
                <span>{parseError}</span>
              </div>
            )}
          </div>
        )}

        {/* Preview */}
        {preview && !result && (
          <div className="space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#6b857c]">
              Pré-visualização (primeiras {Math.min(PREVIEW_ROWS, preview.total)} de {preview.total})
            </p>
            <div className="overflow-x-auto rounded-lg border">
              <table className="w-full text-xs">
                <thead className="bg-[#fafcfb]">
                  <tr>
                    {preview.headers.map((h, i) => (
                      <th key={i} className="whitespace-nowrap px-2.5 py-1.5 text-left font-semibold text-[#6b857c]">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {preview.rows.map((row, ri) => (
                    <tr key={ri} className="border-t">
                      {preview.headers.map((_, ci) => (
                        <td key={ci} className="whitespace-nowrap px-2.5 py-1.5 text-foreground/80">
                          {row[ci] ?? ""}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Results report */}
        {result && (
          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-lg border border-[#b3e6ce] bg-[#DFF6EA] p-3 text-center">
                <CheckCircle2 className="mx-auto h-5 w-5 text-[#008754]" />
                <p className="mt-1 text-lg font-bold text-[#008754]">{result.summary.created}</p>
                <p className="text-xs text-[#1e3129]">criados</p>
              </div>
              <div className="rounded-lg border border-[#f0d9a8] bg-[#fff8ea] p-3 text-center">
                <SkipForward className="mx-auto h-5 w-5 text-[#9a7b1f]" />
                <p className="mt-1 text-lg font-bold text-[#9a7b1f]">{result.summary.skipped}</p>
                <p className="text-xs text-[#1e3129]">ignorados</p>
              </div>
              <div className="rounded-lg border border-[#ffc5c5] bg-[#fff5f5] p-3 text-center">
                <XCircle className="mx-auto h-5 w-5 text-[#b3261e]" />
                <p className="mt-1 text-lg font-bold text-[#b3261e]">{result.summary.errors}</p>
                <p className="text-xs text-[#1e3129]">erros</p>
              </div>
            </div>

            {(result.errors.length > 0 || result.skipped.length > 0) && (
              <div className="max-h-48 overflow-y-auto rounded-lg border divide-y text-xs">
                {result.errors.map((e, i) => (
                  <div key={`e${i}`} className="flex items-start gap-2 p-2">
                    <span className="font-mono shrink-0 text-[#b3261e]">Linha {e.row}</span>
                    <span className="text-muted-foreground">
                      {e.earTag ? `(brinco ${e.earTag}) ` : ""}{e.reason}
                    </span>
                  </div>
                ))}
                {result.skipped.map((s, i) => (
                  <div key={`s${i}`} className="flex items-start gap-2 p-2">
                    <span className="font-mono shrink-0 text-[#9a7b1f]">Linha {s.row}</span>
                    <span className="text-muted-foreground">(brinco {s.earTag}) {s.reason}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        <DialogFooter>
          {result ? (
            <Button onClick={() => handleOpenChange(false)} className="bg-[#008754] hover:bg-[#006e43]">
              Concluir
            </Button>
          ) : (
            <>
              <Button variant="outline" onClick={() => handleOpenChange(false)} disabled={isImporting}>
                Cancelar
              </Button>
              <Button
                onClick={handleImport}
                disabled={!csvText || !!parseError || isImporting}
                className="bg-[#008754] hover:bg-[#006e43]"
              >
                {isImporting ? "Importando…" : preview ? `Importar ${preview.total} linha(s)` : "Importar"}
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
