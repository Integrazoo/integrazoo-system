'use client'
import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import {
  PlusCircle,
  Trash2,
  CheckCircle2,
  XCircle,
  Loader2,
  CalendarIcon,
  Layers,
} from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { PaddockSelect } from "@/components/paddock/paddock-select";

type RowStatus = "idle" | "loading" | "success" | "error";

interface BulkRow {
  id: string;
  earTag: string;
  weightKG: string;
  status: RowStatus;
  errorMsg?: string;
}

interface BulkWeighingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onBulkAdded: () => void;
  // Optional pre-filled ear tags — e.g. "Pesar todos" from a paddock pipes the
  // paddock's animals in so the rancher only types weights.
  initialEarTags?: string[];
}

const createEmptyRow = (earTag = ""): BulkRow => ({
  id: crypto.randomUUID(),
  earTag,
  weightKG: "",
  status: "idle",
});

const DEFAULT_ROW_COUNT = 5;

const buildInitialRows = (initialEarTags?: string[]): BulkRow[] => {
  if (initialEarTags && initialEarTags.length > 0) {
    return initialEarTags.map((t) => createEmptyRow(t));
  }
  return Array.from({ length: DEFAULT_ROW_COUNT }, () => createEmptyRow());
};

export function BulkWeighingModal({ isOpen, onClose, onBulkAdded, initialEarTags }: BulkWeighingModalProps) {
  const [date, setDate] = useState<Date>(new Date());
  const [rows, setRows] = useState<BulkRow[]>(() => buildInitialRows(initialEarTags));

  // Re-seed rows whenever the modal opens with a (new) set of pre-filled tags.
  useEffect(() => {
    if (isOpen) {
      setRows(buildInitialRows(initialEarTags));
      setSubmitted(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, initialEarTags]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [paddockFilter, setPaddockFilter] = useState<string | null>(null);
  const [isLoadingPaddock, setIsLoadingPaddock] = useState(false);

  // Pick a paddock to pre-fill its animals' ear tags (scoped weigh-everyone).
  const loadPaddockAnimals = async (paddockId: string | null) => {
    setPaddockFilter(paddockId);
    if (!paddockId) return;
    setIsLoadingPaddock(true);
    try {
      const res = await fetch(`/api/bovinos?paddockId=${paddockId}&status=ativo&limit=100`);
      if (!res.ok) throw new Error();
      const json = await res.json();
      const tags: string[] = (json.data ?? []).map((b: { earTag: string }) => b.earTag);
      if (tags.length === 0) {
        toast.info("Nenhum animal ativo neste piquete.");
      }
      setRows(buildInitialRows(tags));
      setSubmitted(false);
    } catch {
      toast.error("Não foi possível carregar os animais do piquete.");
    } finally {
      setIsLoadingPaddock(false);
    }
  };

  const addRow = () => setRows((prev) => [...prev, createEmptyRow()]);

  const removeRow = (id: string) => {
    setRows((prev) => prev.filter((r) => r.id !== id));
  };

  const updateRow = (id: string, field: "earTag" | "weightKG", value: string) => {
    setRows((prev) =>
      prev.map((r) =>
        r.id === id ? { ...r, [field]: value, status: "idle", errorMsg: undefined } : r
      )
    );
  };

  const validRows = rows.filter((r) => r.earTag.trim() && r.weightKG.trim());
  const hasErrors = rows.some((r) => r.status === "error");
  const allSuccess = submitted && validRows.length > 0 && rows.every((r) => !r.earTag.trim() || r.status === "success");

  const handleSubmit = async () => {
    if (validRows.length === 0) {
      toast.error("Adicione pelo menos uma pesagem válida.");
      return;
    }

    setIsSubmitting(true);
    setSubmitted(false);

    setRows((prev) =>
      prev.map((r) =>
        r.earTag.trim() && r.weightKG.trim() ? { ...r, status: "loading" } : r
      )
    );

    const results = await Promise.allSettled(
      validRows.map(async (row) => {
        const response = await fetch("/api/bovinos/pesagens", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            bovineEarTag: row.earTag.trim().toUpperCase(),
            weightKG: parseInt(row.weightKG, 10),
            date: date,
          }),
        });

        if (!response.ok) {
          // Guard against non-JSON error bodies (e.g. an HTML 5xx page).
          const err = await response.json().catch(() => ({}));
          throw new Error(err.error || "Falha ao salvar");
        }

        return row.id;
      })
    );

    const rowIdToResult = new Map<string, (typeof results)[number]>();
    validRows.forEach((row, idx) => rowIdToResult.set(row.id, results[idx]));

    setRows((prev) =>
      prev.map((r) => {
        const result = rowIdToResult.get(r.id);
        if (!result) return r;
        if (result.status === "fulfilled") return { ...r, status: "success" };
        return { ...r, status: "error", errorMsg: (result.reason as Error).message };
      })
    );

    const successCount = results.filter((r) => r.status === "fulfilled").length;
    const errorCount = results.filter((r) => r.status === "rejected").length;

    if (successCount > 0) {
      toast.success(`${successCount} pesagem${successCount > 1 ? "s" : ""} registrada${successCount > 1 ? "s" : ""} com sucesso!`);
    }
    if (errorCount > 0) {
      toast.error(`${errorCount} pesagem${errorCount > 1 ? "s" : ""} com erro — verifique os brincos informados.`);
    }

    setIsSubmitting(false);
    setSubmitted(true);

    if (errorCount === 0) {
      onBulkAdded();
    }
  };

  const handleClose = () => {
    if (isSubmitting) return;
    setRows(Array.from({ length: DEFAULT_ROW_COUNT }, () => createEmptyRow()));
    setPaddockFilter(null);
    setDate(new Date());
    setSubmitted(false);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <Layers className="h-5 w-5 text-primary" />
            <DialogTitle>Pesagem em lote</DialogTitle>
          </div>
          <DialogDescription>
            Registre o peso de vários animais de uma vez. Informe o brinco e o peso de cada animal.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4 overflow-hidden">
          {/* Shared date */}
          <div className="flex items-center gap-3 px-1">
            <Label className="shrink-0 text-sm font-medium">Data da Pesagem</Label>
            <Popover open={isCalendarOpen} onOpenChange={setIsCalendarOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className="w-[180px] justify-start text-left font-normal"
                  disabled={isSubmitting}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {format(date, "dd/MM/yyyy")}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={date}
                  onSelect={(d) => {
                    if (d) {
                      setDate(d);
                      setIsCalendarOpen(false);
                    }
                  }}
                  autoFocus
                  disabled={(d) => d > new Date() || d < new Date("1900-01-01")}
                  locale={ptBR}
                />
              </PopoverContent>
            </Popover>
            {submitted && (
              <span className="text-xs text-muted-foreground ml-auto">
                {validRows.length} registro{validRows.length !== 1 ? "s" : ""} enviado{validRows.length !== 1 ? "s" : ""}
              </span>
            )}
          </div>

          {/* Optional: preencher pelos animais de um piquete */}
          <div className="flex items-center gap-3 px-1">
            <Label className="shrink-0 text-sm font-medium">Piquete</Label>
            <div className="w-[220px]">
              <PaddockSelect
                value={paddockFilter}
                onChange={loadPaddockAnimals}
                includeNone
                placeholder="Pesar animais de um piquete"
                className="w-full"
                disabled={isSubmitting || isLoadingPaddock}
              />
            </div>
            {isLoadingPaddock && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
          </div>

          {/* Scrollable table */}
          <div className="border rounded-md overflow-auto flex-1 max-h-[380px]">
            <Table>
              <TableHeader className="sticky top-0 bg-background z-10">
                <TableRow>
                  <TableHead className="w-10 text-center">#</TableHead>
                  <TableHead>Brinco do Animal</TableHead>
                  <TableHead className="w-40">Peso (kg)</TableHead>
                  <TableHead className="w-16 text-center">Status</TableHead>
                  <TableHead className="w-12"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row, idx) => (
                  <TableRow
                    key={row.id}
                    className={cn(
                      row.status === "success" && "bg-primary-light/50",
                      row.status === "error" && "bg-destructive/5"
                    )}
                  >
                    <TableCell className="text-muted-foreground text-xs text-center">
                      {idx + 1}
                    </TableCell>
                    <TableCell className="py-2">
                      <div className="space-y-1">
                        <Input
                          placeholder="Ex: 1045"
                          value={row.earTag}
                          onChange={(e) => updateRow(row.id, "earTag", e.target.value)}
                          disabled={isSubmitting || row.status === "success"}
                          className={cn(
                            "h-8 font-mono text-sm",
                            row.status === "error" && "border-destructive focus-visible:ring-destructive"
                          )}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              const el = e.currentTarget.closest("tr")?.nextElementSibling?.querySelector("input");
                              el?.focus();
                            }
                          }}
                        />
                        {row.status === "error" && row.errorMsg && (
                          <p className="text-xs text-destructive px-1">{row.errorMsg}</p>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="py-2">
                      <Input
                        type="number"
                        placeholder="320"
                        value={row.weightKG}
                        onChange={(e) => updateRow(row.id, "weightKG", e.target.value)}
                        disabled={isSubmitting || row.status === "success"}
                        min={1}
                        className={cn(
                          "h-8 text-sm",
                          row.status === "error" && "border-destructive focus-visible:ring-destructive"
                        )}
                      />
                    </TableCell>
                    <TableCell className="text-center py-2">
                      {row.status === "idle" && row.earTag && row.weightKG && (
                        <span className="inline-block h-2 w-2 rounded-full bg-muted-foreground/30" />
                      )}
                      {row.status === "loading" && (
                        <Loader2 className="h-4 w-4 animate-spin mx-auto text-muted-foreground" />
                      )}
                      {row.status === "success" && (
                        <CheckCircle2 className="h-4 w-4 mx-auto text-primary" />
                      )}
                      {row.status === "error" && (
                        <XCircle className="h-4 w-4 mx-auto text-destructive" />
                      )}
                    </TableCell>
                    <TableCell className="py-2">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => removeRow(row.id)}
                        disabled={isSubmitting || row.status === "success" || rows.length === 1}
                        aria-label="Remover linha"
                      >
                        <Trash2 className="h-3.5 w-3.5 text-muted-foreground hover:text-destructive transition-colors" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={addRow}
            disabled={isSubmitting}
            className="w-full border-dashed text-muted-foreground hover:text-foreground"
          >
            <PlusCircle className="mr-2 h-4 w-4" />
            Adicionar Linha
          </Button>
        </div>

        <DialogFooter className="gap-2 pt-2">
          {hasErrors && !isSubmitting && (
            <p className="text-xs text-muted-foreground mr-auto self-center">
              Corrija os erros e tente novamente.
            </p>
          )}
          <Button variant="outline" size="lg" onClick={handleClose} disabled={isSubmitting}>
            {allSuccess ? "Fechar" : "Cancelar"}
          </Button>
          <Button
            size="lg"
            onClick={handleSubmit}
            disabled={isSubmitting || validRows.length === 0}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Salvando…
              </>
            ) : (
              <>
                <CheckCircle2 className="mr-2 h-4 w-4" />
                Salvar {validRows.length > 0 ? `${validRows.length} pesagem${validRows.length > 1 ? "s" : ""}` : "pesagens"}
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
