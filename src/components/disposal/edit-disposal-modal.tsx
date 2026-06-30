"use client"
import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandInput, CommandList, CommandItem, CommandGroup, CommandEmpty } from "@/components/ui/command";
import { Check, ChevronsUpDown, Loader2, CalendarIcon, LogOut, X } from "lucide-react";
import { toast } from "sonner";
import { EarTag } from "@/components/landing/marks";
import { Calendar } from "@/components/ui/calendar";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Bovine } from "@/lib/models/bovine";
import { Disposal } from "@/lib/models/disposal";
import { cn } from "@/lib/utils";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { disposalReasonEnum } from "@/lib/models/disposal";
import { useRouter } from 'next/navigation';

interface EditDisposalModalProps {
  isOpen: boolean;
  onClose: () => void;
  disposal: Disposal | null;
  onDisposalUpdated?: () => void;
}

export function EditDisposalModal({ isOpen, onClose, disposal, onDisposalUpdated }: EditDisposalModalProps) {
  const [bovineSearch, setBovineSearch] = useState("");
  const [foundBovines, setFoundBovines] = useState<Bovine[]>([]);
  const [selectedBovine, setSelectedBovine] = useState<Bovine | null>(null);
  const [reason, setReason] = useState<typeof disposalReasonEnum.def.type | undefined>(undefined);
  const [observation, setObservation] = useState("");
  const [date, setDate] = useState<Date | null>(new Date());
  const [salePrice, setSalePrice] = useState<string>("");
  const [buyer, setBuyer] = useState<string>("");
  const [saleWeightKg, setSaleWeightKg] = useState<string>("");
  const [isSearching, setIsSearching] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const router = useRouter();

  useEffect(() => {
    if (!disposal) {
      setSelectedBovine(null);
      setReason(undefined);
      setObservation("");
      setDate(new Date());
      setSalePrice("");
      setBuyer("");
      setSaleWeightKg("");
      return;
    }
    setObservation(disposal.observation || "");
    setReason(disposal.reason as any);
    setDate(new Date(disposal.date));
    setSalePrice(disposal.salePrice != null ? String(disposal.salePrice) : "");
    setBuyer(disposal.buyer ?? "");
    setSaleWeightKg(disposal.saleWeightKg != null ? String(disposal.saleWeightKg) : "");
    setSelectedBovine({ earTag: disposal.bovineEarTag, name: '' } as Bovine);
  }, [disposal]);

  const fetchBovines = useCallback(async (searchQuery: string) => {
    setIsSearching(true);
    try {
      const url = searchQuery ? `/api/bovinos?search=${searchQuery}&limit=5` : `/api/bovinos?limit=5`;
      const response = await fetch(url);
      const data = await response.json();
      setFoundBovines(data.data || []);
    } catch (err) {
      console.error(err);
      setFoundBovines([]);
    } finally {
      setIsSearching(false);
    }
  }, []);

  useEffect(() => {
    if (bovineSearch.length === 0) return;
    const t = setTimeout(() => fetchBovines(bovineSearch), 300);
    return () => clearTimeout(t);
  }, [bovineSearch, fetchBovines]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!disposal) return;
    setIsSaving(true);
    try {
      const body: any = {};
      if (reason) body.reason = reason;
      if (observation !== undefined) body.observation = observation;
      if (date) body.date = date;
      if (selectedBovine?.earTag) body.bovineEarTag = selectedBovine.earTag;
      // Financial fields — only meaningful for a sale. Empty string -> null clears it.
      if ((reason as string) === 'venda') {
        body.salePrice = salePrice.trim() !== '' ? Number(salePrice) : null;
        body.buyer = buyer.trim() !== '' ? buyer : null;
        body.saleWeightKg = saleWeightKg.trim() !== '' ? Number(saleWeightKg) : null;
      } else {
        body.salePrice = null;
        body.buyer = null;
        body.saleWeightKg = null;
      }

      const res = await fetch(`/api/bovinos/saidas?id=${disposal.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const resp = await res.json();
      if (!res.ok) throw new Error(resp.error || 'Falha ao atualizar registro');

      toast.success('Saída atualizada', {
        description: selectedBovine?.earTag ? `Brinco ${selectedBovine.earTag}` : undefined,
      });
      onDisposalUpdated?.();
      onClose();
      router.refresh();
    } catch (err: any) {
      toast.error(err.message || 'Erro ao atualizar!');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[440px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <LogOut className="h-5 w-5 text-secondary" />
            Editar saída
          </DialogTitle>
          <DialogDescription>Atualize os dados desta saída.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-5 pt-1">
          {/* Animal */}
          <div className="space-y-1.5">
            <Label className="text-sm font-semibold">Animal</Label>
            {selectedBovine ? (
              <div className="flex items-center gap-3 rounded-lg border border-primary/30 bg-primary-light px-3 py-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-card text-primary">
                  <EarTag style={{ width: 18, height: 18 }} />
                </span>
                <div className="min-w-0 flex-1">
                  <span className="block text-base font-bold tabular-nums leading-tight text-ink">{selectedBovine.earTag}</span>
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
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="h-11 w-full justify-between font-normal text-muted-foreground">
                    Buscar por brinco ou nome…
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
                  <Command>
                    <CommandInput placeholder="Ex.: 5123 ou Mimosa" value={bovineSearch} onValueChange={setBovineSearch} />
                    <CommandList>
                      {isSearching && <div className="flex justify-center py-3"><Loader2 className="h-4 w-4 animate-spin text-muted-foreground" /></div>}
                      <CommandEmpty>Nenhum animal encontrado.</CommandEmpty>
                      <CommandGroup>
                        {foundBovines.map((b) => (
                          <CommandItem key={b.earTag} value={`${b.earTag} ${b.name}`} onSelect={() => { setSelectedBovine(b); setBovineSearch(''); }}>
                            <Check className="mr-2 h-4 w-4 opacity-0" />
                            <span className="font-semibold tabular-nums">{b.earTag}</span>
                            {b.name && <span className="ml-2 text-muted-foreground">{b.name}</span>}
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
            )}
          </div>

          {/* Motivo */}
          <div className="space-y-1.5">
            <Label className="text-sm font-semibold">Motivo</Label>
            <Select value={reason} onValueChange={(v) => setReason(v as any)}>
              <SelectTrigger className="h-11 w-full"><SelectValue placeholder="Selecione o motivo" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="venda">Venda</SelectItem>
                <SelectItem value="morte">Morte</SelectItem>
                <SelectItem value="finalizado">Finalizado</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Campos financeiros — apenas para venda */}
          {(reason as string) === 'venda' && (
            <div className="grid grid-cols-2 gap-3 rounded-lg border border-[#b3e6ce] bg-primary-light/50 p-3">
              <div className="flex flex-col gap-1.5">
                <Label className="text-sm font-semibold">Preço (R$)</Label>
                <div className="relative">
                  <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-muted-foreground pointer-events-none">R$</span>
                  <Input type="number" inputMode="decimal" step="0.01" min="0" placeholder="Ex.: 4500,00" className="h-11 pl-8 tabular-nums" value={salePrice} onChange={(e) => setSalePrice(e.target.value)} />
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label className="text-sm font-semibold">Peso na venda (kg)</Label>
                <div className="relative">
                  <Input type="number" inputMode="numeric" min="0" placeholder="Ex.: 480" className="h-11 pr-8 tabular-nums" value={saleWeightKg} onChange={(e) => setSaleWeightKg(e.target.value)} />
                  <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-muted-foreground pointer-events-none">kg</span>
                </div>
              </div>
              <div className="col-span-2 flex flex-col gap-1.5">
                <Label className="text-sm font-semibold">Comprador</Label>
                <Input className="h-11" placeholder="Ex.: Fazenda Boa Vista" value={buyer} onChange={(e) => setBuyer(e.target.value)} />
              </div>
            </div>
          )}

          {/* Data */}
          <div className="space-y-1.5">
            <Label className="text-sm font-semibold">Data</Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" className={cn("h-11 w-full justify-start text-left font-normal", !date && "text-muted-foreground") }>
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {date ? format(date, 'dd/MM/yyyy', { locale: ptBR }) : 'Selecione a data'}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar mode="single" selected={date || undefined} onSelect={(d) => d && setDate(d)} captionLayout="dropdown" locale={ptBR} />
              </PopoverContent>
            </Popover>
          </div>

          {/* Descrição */}
          <div className="space-y-1.5">
            <Label className="text-sm font-semibold">
              Descrição <span className="text-xs text-muted-foreground font-normal">(opcional)</span>
            </Label>
            <Textarea className="resize-none" rows={3} placeholder="Detalhe o motivo da saída…" value={observation} onChange={(e) => setObservation(e.target.value)} />
          </div>

          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" size="lg" onClick={onClose}>Cancelar</Button>
            <Button type="submit" size="lg" variant="secondary" disabled={isSaving}>
              {isSaving ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Salvando…</> : 'Salvar saída'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
