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
import { Check, ChevronsUpDown, Loader2, CalendarIcon } from "lucide-react";
import { cn } from "@/lib/utils";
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

      if (result?.queued) {
        toast.success("Sem conexão — a pesagem será sincronizada automaticamente.");
      } else {
        // Re-mint so a second genuinely-different save in the same open session
        // gets a fresh id and is not dropped by onConflictDoNothing.
        setRequestId(mintId());
        toast.success("Pesagem adicionada com sucesso!");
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
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Adicionar Nova Pesagem</DialogTitle>
          <DialogDescription>
            Preencha os dados abaixo para registrar o peso de um animal.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 py-4">
            {/* Campo de seleção do bovino */}
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="bovine" className="text-right">Animal</Label>
              <Popover open={isPopoverOpen} onOpenChange={setIsPopoverOpen}>
                <PopoverTrigger asChild className="col-span-3">
                  <Button
                    variant="outline"
                    role="combobox"
                    aria-expanded={isPopoverOpen}
                    className="w-full justify-between"
                  >
                    {selectedBovine
                      ? `${selectedBovine.earTag} - ${selectedBovine.name || 'Sem nome'}`
                      : "Selecione ou busque um animal..."}
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[300px] p-0">
                  <Command>
                    <CommandInput
                      placeholder="Buscar por brinco ou nome..."
                      value={bovineSearch}
                      onValueChange={setBovineSearch}
                    />
                    <CommandList>
                      {isSearching && (
                        <div className="flex justify-center py-2">
                          <Loader2 className="h-4 w-4 animate-spin" />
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
                                selectedBovine?.earTag === bovine.earTag ? "opacity-100" : "opacity-0"
                              )}
                            />
                            {bovine.earTag} - {bovine.name || 'Sem nome'}
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
            </div>

            {/* Peso */}
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="weight" className="text-right">Peso (KG)</Label>
              <Input
                id="weight"
                type="number"
                inputMode="numeric"
                enterKeyHint="done"
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                className="col-span-3"
              />
            </div>

            {/* Data com calendar shadcn */}
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="date" className="text-right">Data</Label>
              <Popover>
                <PopoverTrigger asChild className="col-span-3">
                  <Button
                    variant="outline"
                    className={cn(
                      "w-full justify-start text-left font-normal",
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

            {error && <p className="text-sm text-red-500 col-span-4 text-center">{error}</p>}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
            <Button type="submit" disabled={isSaving}>
              {isSaving ? "Salvando..." : "Salvar Pesagem"}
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
