'use client'
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Check, ChevronsUpDown, Loader2, CalendarIcon, Scale, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { EarTag } from "@/components/landing/marks";
import { Bovine } from "@/lib/models/bovine";
import { checkWeightVariation } from "@/lib/utils/bovine-calculations";
import { toast } from "sonner";
import { queuedFetch, mintId, putMirrorMany, searchMirror } from "@/lib/offline/outbox";

import { Calendar } from "@/components/ui/calendar";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

interface AddWeighingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onWeighingAdded: () => void;
}

export function AddWeighingModal({ isOpen, onClose, onWeighingAdded }: AddWeighingModalProps) {
  const [bovineSearch, setBovineSearch] = useState("");
  const [foundBovines, setFoundBovines] = useState<Bovine[]>([]);
  const [selectedBovine, setSelectedBovine] = useState<Bovine | null>(null);
  const [lastWeight, setLastWeight] = useState<number | null>(null);
  const [weight, setWeight] = useState("");
  const [date, setDate] = useState<Date>(new Date());
  const [isSaving, setIsSaving] = useState(false);
  // UUID minted ONCE when the modal opens; reused on every retry so an offline
  // replay dedupes against the same weighing row.
  const [requestId, setRequestId] = useState<string>(() => mintId());
  const [isPopoverOpen, setIsPopoverOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [variationPrompt, setVariationPrompt] = useState<{
    previous: number;
    next: number;
  } | null>(null);

  // Mint a fresh request id each time the modal opens (capture time).
  useEffect(() => {
    if (isOpen) setRequestId(mintId());
  }, [isOpen]);

  useEffect(() => {
    if (bovineSearch.length < 2) {
      setFoundBovines([]);
      return;
    }

    setIsSearching(true);
    const timer = setTimeout(async () => {
      try {
        // Offline branch: filter the local herd mirror instead of fetching.
        if (typeof navigator !== "undefined" && !navigator.onLine) {
          const rows = await searchMirror(bovineSearch, 5);
          setFoundBovines(rows.map((r) => ({ ...r } as unknown as Bovine)));
          return;
        }
        const response = await fetch(`/api/bovinos?search=${bovineSearch}&limit=5`);
        const data = await response.json();
        const list: Bovine[] = data.data || [];
        setFoundBovines(list);
        // Project results into the offline mirror for later offline search.
        void putMirrorMany(
          list.map((b) => ({
            earTag: b.earTag,
            name: b.name ?? null,
            sex: b.sex ?? null,
            status: b.status ?? null,
          })),
        );
      } finally {
        setIsSearching(false);
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [bovineSearch]);

  // Load the most recent weighing for the selected animal, for the sanity check.
  useEffect(() => {
    if (!selectedBovine) {
      setLastWeight(null);
      return;
    }
    let active = true;
    (async () => {
      try {
        const res = await fetch(
          `/api/bovinos/pesagens?earTag=${encodeURIComponent(selectedBovine.earTag)}&limit=1`,
        );
        if (!res.ok) return;
        const json = await res.json();
        const latest = json.data?.[0];
        if (active) setLastWeight(latest ? Number(latest.weightKG) : null);
      } catch {
        /* non-critical */
      }
    })();
    return () => {
      active = false;
    };
  }, [selectedBovine]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBovine || !weight || !date) {
      setError("Todos os campos são obrigatórios.");
      return;
    }

    // Sanity check against the animal's most recent weighing.
    // window.confirm is blocked in iOS standalone PWA mode, so we surface the
    // confirmation via an AlertDialog and resume the save on confirm.
    const newWeight = parseInt(weight, 10);
    const variation = checkWeightVariation(newWeight, lastWeight);
    if (variation) {
      setVariationPrompt({ previous: variation.previous, next: variation.next });
      return;
    }

    await saveWeighing();
  };

  const saveWeighing = async () => {
    if (!selectedBovine || !weight || !date) return;

    setError(null);
    setIsSaving(true);

    try {
      const response = await queuedFetch('/api/bovinos/pesagens', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: requestId,
          bovineEarTag: selectedBovine.earTag,
          weightKG: parseInt(weight, 10),
          date: date,
        }),
      }, 'pesagem');

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Falha ao salvar a pesagem');
      }

      const result = await response.json().catch(() => null);

      // Reset form
      setSelectedBovine(null);
      setLastWeight(null);
      setWeight("");
      setDate(new Date());

      const savedEarTag = selectedBovine.earTag;
      const savedWeight = parseInt(weight, 10);
      if (result?.queued) {
        toast.success("Sem conexão — a pesagem será sincronizada automaticamente.", {
          description: `Brinco ${savedEarTag} · ${savedWeight} kg`,
        });
      } else {
        // Re-mint so a second genuinely-different save in the same open session
        // gets a fresh id and is not dropped by onConflictDoNothing.
        setRequestId(mintId());
        toast.success("Pesagem salva", {
          description: `Brinco ${savedEarTag} · ${savedWeight} kg`,
        });
      }
      onWeighingAdded();
      onClose();
    } catch (err: any) {
      setError(err.message);
      toast.error(err.message);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[440px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Scale className="h-5 w-5 text-primary" />
            Registrar pesagem
          </DialogTitle>
          <DialogDescription>
            Escolha o animal e informe o peso registrado na balança.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-5 pt-1">
          {/* Animal */}
          <div className="space-y-1.5">
            <Label htmlFor="bovine" className="text-sm font-semibold">
              Animal <span className="text-destructive">*</span>
            </Label>
            {selectedBovine ? (
              <div className="flex items-center gap-3 rounded-lg border border-primary/30 bg-primary-light px-3 py-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-card text-primary">
                  <EarTag style={{ width: 18, height: 18 }} />
                </span>
                <div className="min-w-0 flex-1">
                  <span className="block text-base font-bold tabular-nums leading-tight text-ink">
                    {selectedBovine.earTag}
                  </span>
                  {selectedBovine.name && (
                    <span className="block truncate text-sm text-primary-dark">{selectedBovine.name}</span>
                  )}
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  className="shrink-0 text-primary-dark hover:bg-card/60"
                  onClick={() => setSelectedBovine(null)}
                  aria-label="Trocar animal selecionado"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ) : (
              <Popover open={isPopoverOpen} onOpenChange={setIsPopoverOpen}>
                <PopoverTrigger asChild>
                  <Button
                    id="bovine"
                    variant="outline"
                    role="combobox"
                    aria-expanded={isPopoverOpen}
                    className="h-11 w-full justify-between font-normal text-muted-foreground"
                  >
                    Buscar por brinco ou nome…
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
                  <Command>
                    <CommandInput
                      placeholder="Ex.: 5123 ou Mimosa"
                      value={bovineSearch}
                      onValueChange={setBovineSearch}
                    />
                    <CommandList>
                      {isSearching && (
                        <div className="flex justify-center py-3">
                          <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                        </div>
                      )}
                      <CommandEmpty>Nenhum animal encontrado.</CommandEmpty>
                      <CommandGroup>
                        {foundBovines.map((bovine) => (
                          <CommandItem
                            key={bovine.earTag}
                            value={[bovine.earTag, bovine.name].filter(Boolean).join(' ')}
                            onSelect={() => {
                              setSelectedBovine(bovine);
                              setIsPopoverOpen(false);
                            }}
                          >
                            <Check
                              className={cn(
                                "mr-2 h-4 w-4",
                                "opacity-0"
                              )}
                            />
                            <span className="font-semibold tabular-nums">{bovine.earTag}</span>
                            {bovine.name && <span className="ml-2 text-muted-foreground">{bovine.name}</span>}
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
            )}
          </div>

          {/* Peso */}
          <div className="space-y-1.5">
            <Label htmlFor="weight" className="text-sm font-semibold">
              Peso (kg) <span className="text-destructive">*</span>
            </Label>
            <div className="relative">
              <Input
                id="weight"
                type="number"
                inputMode="numeric"
                enterKeyHint="done"
                placeholder="Ex.: 412"
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                className="h-11 pr-10 text-base tabular-nums"
              />
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-muted-foreground">
                kg
              </span>
            </div>
            {lastWeight != null && (
              <p className="text-xs text-muted-foreground">
                Última pesagem: <span className="font-medium tabular-nums text-foreground">{lastWeight} kg</span>
              </p>
            )}
          </div>

          {/* Data com calendar shadcn */}
          <div className="space-y-1.5">
            <Label htmlFor="date" className="text-sm font-semibold">Data</Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  id="date"
                  variant="outline"
                  className={cn(
                    "h-11 w-full justify-start text-left font-normal",
                    !date && "text-muted-foreground"
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {date ? format(date, "dd/MM/yyyy", { locale: ptBR }) : "Selecione a data"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={date}
                  onSelect={(d) => d && setDate(d)}
                  captionLayout="dropdown"
                  locale={ptBR}
                />
              </PopoverContent>
            </Popover>
          </div>

          {error && (
            <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive" role="alert">
              {error}
            </p>
          )}

          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" size="lg" onClick={onClose}>Cancelar</Button>
            <Button type="submit" size="lg" disabled={isSaving || !selectedBovine}>
              {isSaving ? (
                <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Salvando…</>
              ) : (
                "Salvar pesagem"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>

      <AlertDialog
        open={variationPrompt !== null}
        onOpenChange={(open) => {
          if (!open) setVariationPrompt(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Variação de peso incomum</AlertDialogTitle>
            <AlertDialogDescription>
              {variationPrompt
                ? `A variação registrada (${variationPrompt.previous}kg → ${variationPrompt.next}kg) está fora do esperado. Deseja confirmar mesmo assim?`
                : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isSaving}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              disabled={isSaving}
              onClick={() => {
                setVariationPrompt(null);
                void saveWeighing();
              }}
            >
              Confirmar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Dialog>
  );
}
