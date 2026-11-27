"use client";

import { useRef, useState } from "react";
import {
  AlertTriangle,
  Download,
  FileText,
  GitMerge,
  RefreshCcw,
  UploadCloud,
} from "lucide-react";
import { toast } from "sonner";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  BACKUP_FORMAT,
  BACKUP_TABLE_KEYS,
  BACKUP_TABLE_LABELS,
  type BackupTableKey,
} from "@/lib/account-backup/labels";

type ImportMode = "mesclar" | "substituir";
type Counts = Record<BackupTableKey, number>;
type ImportSummary = Record<BackupTableKey, { created: number; skipped: number }>;

/** Same ceiling the server enforces on the decompressed file. */
const MAX_FILE_BYTES = 50 * 1024 * 1024;

const MODES: { value: ImportMode; title: string; description: string; icon: typeof GitMerge }[] = [
  {
    value: "mesclar",
    title: "Mesclar",
    description:
      "Acrescenta o que falta. Animais com brinco já cadastrado são ignorados, junto com o histórico deles no arquivo.",
    icon: GitMerge,
  },
  {
    value: "substituir",
    title: "Substituir",
    description:
      "Apaga os dados atuais desta conta e coloca os do arquivo no lugar. Use para restaurar um backup.",
    icon: RefreshCcw,
  },
];

const formatDateTime = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? "data desconhecida"
    : d.toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
};

/** gzip the file before upload so large herds fit the hosting body limit. */
async function compress(text: string): Promise<BodyInit> {
  if (typeof CompressionStream === "undefined") return text;
  const stream = new Blob([text]).stream().pipeThrough(new CompressionStream("gzip"));
  return new Response(stream).blob();
}

function filenameFrom(res: Response): string {
  const match = res.headers.get("content-disposition")?.match(/filename="([^"]+)"/);
  return match?.[1] ?? "integrazoo_backup.json";
}

interface AccountBackupDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function AccountBackupDialog({ open, onOpenChange }: AccountBackupDialogProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [isExporting, setIsExporting] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [fileText, setFileText] = useState<string | null>(null);
  const [fileInfo, setFileInfo] = useState<{ exportedAt: string; counts: Counts } | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [mode, setMode] = useState<ImportMode>("mesclar");
  const [confirmReplace, setConfirmReplace] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [importError, setImportError] = useState<{ error: string; details?: string[] } | null>(null);
  const [summary, setSummary] = useState<ImportSummary | null>(null);

  const reset = () => {
    setFileName(null);
    setFileText(null);
    setFileInfo(null);
    setFileError(null);
    setMode("mesclar");
    setImportError(null);
    setSummary(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleOpenChange = (next: boolean) => {
    if (isImporting) return;
    // Reload after an import so every screen and the offline herd mirror
    // pick up the new data.
    if (!next && summary) {
      window.location.reload();
      return;
    }
    onOpenChange(next);
    if (!next) reset();
  };

  const handleExport = async () => {
    setIsExporting(true);
    try {
      const res = await fetch("/api/conta/backup", { cache: "no-store" });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.error || "Falha ao gerar o backup.");
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filenameFrom(res);
      a.click();
      URL.revokeObjectURL(url);
      toast.success("Backup baixado.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Falha ao gerar o backup.");
    } finally {
      setIsExporting(false);
    }
  };

  const handleFile = async (file: File) => {
    setFileName(file.name);
    setFileText(null);
    setFileInfo(null);
    setFileError(null);
    setImportError(null);

    if (file.size > MAX_FILE_BYTES) {
      setFileError("Arquivo muito grande (máximo 50 MB).");
      return;
    }

    let text: string;
    let json: { format?: unknown; exportedAt?: unknown; data?: Record<string, unknown> };
    try {
      text = await file.text();
      json = JSON.parse(text);
    } catch {
      setFileError("O arquivo não é um JSON válido.");
      return;
    }

    if (json?.format !== BACKUP_FORMAT || typeof json.data !== "object" || json.data === null) {
      setFileError("Este arquivo não é um backup do Integrazoo.");
      return;
    }

    const data = json.data;
    const counts = Object.fromEntries(
      BACKUP_TABLE_KEYS.map((k) => [k, Array.isArray(data[k]) ? (data[k] as unknown[]).length : 0]),
    ) as Counts;

    setFileText(text);
    setFileInfo({ exportedAt: String(json.exportedAt ?? ""), counts });
  };

  const runImport = async () => {
    if (!fileText) return;
    setIsImporting(true);
    setImportError(null);
    try {
      const res = await fetch(`/api/conta/backup?modo=${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/octet-stream" },
        body: await compress(fileText),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setImportError({
          error: data?.error || "Falha ao importar o backup.",
          details: data?.details,
        });
        return;
      }
      setSummary(data.summary as ImportSummary);
      toast.success("Backup importado.");
    } catch {
      setImportError({ error: "Não foi possível enviar o arquivo. Verifique sua conexão." });
    } finally {
      setIsImporting(false);
    }
  };

  const handleImportClick = () => {
    if (mode === "substituir") setConfirmReplace(true);
    else void runImport();
  };

  return (
    <>
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="sm:max-w-xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Backup dos dados</DialogTitle>
            <DialogDescription>
              Guarde uma cópia de tudo o que está na sua conta ou traga os dados de outra conta.
            </DialogDescription>
          </DialogHeader>

          {summary ? (
            <ImportReport summary={summary} />
          ) : (
            <div className="space-y-5">
              {/* Export */}
              <section className="space-y-2">
                <h3 className="text-sm font-semibold text-ink">Exportar</h3>
                <p className="text-sm text-muted-foreground">
                  Baixa um arquivo .json com animais, pesagens, saídas, eventos reprodutivos e
                  sanitários, piquetes, movimentações e protocolos sanitários.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  className="gap-2"
                  onClick={handleExport}
                  disabled={isExporting}
                >
                  <Download className="h-4 w-4" />
                  {isExporting ? "Gerando…" : "Baixar backup"}
                </Button>
              </section>

              <div className="border-t" />

              {/* Import */}
              <section className="space-y-3">
                <h3 className="text-sm font-semibold text-ink">Importar</h3>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full flex flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-border bg-card py-5 px-4 text-center transition-colors hover:border-primary hover:bg-primary-light/35"
                >
                  <UploadCloud className="h-7 w-7 text-primary" />
                  <span className="text-sm font-medium text-ink">
                    {fileName ? "Trocar arquivo" : "Selecionar arquivo de backup (.json)"}
                  </span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,application/json"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void handleFile(f);
                  }}
                />

                {fileError && <ErrorBox error={fileError} />}

                {fileInfo && (
                  <div className="rounded-lg border bg-muted/40 p-3 space-y-2">
                    <div className="flex items-center gap-2 text-sm text-ink">
                      <FileText className="h-4 w-4 shrink-0 text-primary" />
                      <span className="truncate font-medium">{fileName}</span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Backup gerado em {formatDateTime(fileInfo.exportedAt)}
                    </p>
                    <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
                      {BACKUP_TABLE_KEYS.map((k) => (
                        <div key={k} className="flex justify-between gap-2">
                          <dt className="text-muted-foreground">{BACKUP_TABLE_LABELS[k]}</dt>
                          <dd className="font-medium tabular-nums text-ink">
                            {fileInfo.counts[k].toLocaleString("pt-BR")}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                )}

                {fileInfo && (
                  <div role="radiogroup" aria-label="Modo de importação" className="grid gap-2 sm:grid-cols-2">
                    {MODES.map((m) => {
                      const selected = mode === m.value;
                      const Icon = m.icon;
                      return (
                        <button
                          key={m.value}
                          type="button"
                          role="radio"
                          aria-checked={selected}
                          onClick={() => setMode(m.value)}
                          className={cn(
                            "rounded-lg border p-3 text-left transition-colors",
                            selected
                              ? m.value === "substituir"
                                ? "border-destructive bg-destructive/5"
                                : "border-primary bg-primary-light/50"
                              : "border-border hover:border-primary/50",
                          )}
                        >
                          <span className="flex items-center gap-2 text-sm font-semibold text-ink">
                            <Icon className="h-4 w-4" />
                            {m.title}
                          </span>
                          <span className="mt-1 block text-xs leading-relaxed text-muted-foreground">
                            {m.description}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {importError && <ErrorBox error={importError.error} details={importError.details} />}
              </section>
            </div>
          )}

          <DialogFooter>
            {summary ? (
              <Button onClick={() => handleOpenChange(false)}>Concluir</Button>
            ) : (
              <>
                <Button variant="outline" onClick={() => handleOpenChange(false)} disabled={isImporting}>
                  Fechar
                </Button>
                <Button
                  onClick={handleImportClick}
                  disabled={!fileText || isImporting}
                  variant={mode === "substituir" ? "destructive" : "default"}
                >
                  {isImporting
                    ? "Importando…"
                    : mode === "substituir"
                      ? "Substituir dados"
                      : "Mesclar dados"}
                </Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={confirmReplace} onOpenChange={setConfirmReplace}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Substituir todos os dados?</AlertDialogTitle>
            <AlertDialogDescription>
              Os animais, piquetes, protocolos e todo o histórico atuais desta conta serão
              apagados e trocados pelos do arquivo. Isso não pode ser desfeito. Se quiser guardar
              o estado atual, baixe um backup antes.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-white hover:bg-destructive/90"
              onClick={() => void runImport()}
            >
              Apagar e substituir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function ErrorBox({ error, details }: { error: string; details?: string[] }) {
  return (
    <div className="rounded-md border border-destructive/25 bg-destructive/5 p-3 text-sm text-destructive">
      <div className="flex items-start gap-2">
        <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
        <span>{error}</span>
      </div>
      {details && details.length > 0 && (
        <ul className="mt-2 max-h-32 overflow-y-auto space-y-0.5 pl-6 font-mono text-xs">
          {details.map((d, i) => (
            <li key={i}>{d}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

function ImportReport({ summary }: { summary: ImportSummary }) {
  return (
    <div className="space-y-2">
      <p className="text-sm text-ink">Importação concluída.</p>
      <div className="overflow-hidden rounded-lg border">
        <table className="w-full text-sm">
          <thead className="bg-muted/40 text-xs text-muted-foreground">
            <tr>
              <th className="px-3 py-1.5 text-left font-semibold">Tipo</th>
              <th className="px-3 py-1.5 text-right font-semibold">Criados</th>
              <th className="px-3 py-1.5 text-right font-semibold">Ignorados</th>
            </tr>
          </thead>
          <tbody>
            {BACKUP_TABLE_KEYS.map((k) => (
              <tr key={k} className="border-t">
                <td className="px-3 py-1.5 text-ink">{BACKUP_TABLE_LABELS[k]}</td>
                <td className="px-3 py-1.5 text-right tabular-nums">{summary[k].created}</td>
                <td className="px-3 py-1.5 text-right tabular-nums text-muted-foreground">
                  {summary[k].skipped}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-muted-foreground">A página será recarregada ao concluir.</p>
    </div>
  );
}
