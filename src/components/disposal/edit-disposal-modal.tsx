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
import { Check, ChevronsUpDown, Loader2, CalendarIcon } from "lucide-react";
import { toast } from "sonner";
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
  const [isSearching, setIsSearching] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const router = useRouter();

  useEffect(() => {
    if (!disposal) {
      setSelectedBovine(null);
      setReason(undefined);
      setObservation("");
      setDate(new Date());
      return;
    }
    setObservation(disposal.observation || "");
    setReason(disposal.reason as any);
    setDate(new Date(disposal.date));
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

      const res = await fetch(`/api/bovinos/saidas?id=${disposal.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const resp = await res.json();
      if (!res.ok) throw new Error(resp.error || 'Falha ao atualizar registro');

      toast.success('Registro atualizado com sucesso');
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
      <DialogContent className="sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle>Editar Registro de Saída</DialogTitle>
          <DialogDescription>Atualize os campos necessários.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label className="text-right">Brinco</Label>
              <Popover>
                <PopoverTrigger asChild className="col-span-3">
                  <Button variant="outline" className="w-full justify-between">
                    {selectedBovine ? `${selectedBovine.earTag} ${selectedBovine.name ? '- ' + selectedBovine.name : ''}` : 'Selecione ou busque um animal...'}
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[300px] p-0">
                  <Command>
                    <CommandInput placeholder="Buscar por brinco ou nome..." value={bovineSearch} onValueChange={setBovineSearch} />
                    <CommandList>
                      {isSearching && <div className="flex justify-center py-2"><Loader2 className="h-4 w-4 animate-spin" /></div>}
                      <CommandEmpty>Nenhum animal encontrado.</CommandEmpty>
                      <CommandGroup>
                        {foundBovines.map((b) => (
                          <CommandItem key={b.earTag} value={`${b.earTag} ${b.name}`} onSelect={() => { setSelectedBovine(b); setBovineSearch(''); }}>
                            <Check className="mr-2 h-4 w-4" />
                            {b.earTag} - {b.name}
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
            </div>

            <div className="grid grid-cols-4 items-center gap-4">
              <Label className="text-right">Motivo</Label>
              <Select value={reason} onValueChange={(v) => setReason(v as any)}>
                <SelectTrigger className="col-span-3"><SelectValue placeholder="Selecione o motivo" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="venda">Venda</SelectItem>
                  <SelectItem value="finalizado">Finalizado</SelectItem>
                  <SelectItem value="morte">Morte</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-4 items-center gap-4">
              <Label className="text-right">Descrição</Label>
              <Textarea className="col-span-3" value={observation} onChange={(e) => setObservation(e.target.value)} />
            </div>

            <div className="grid grid-cols-4 items-center gap-4">
              <Label className="text-right">Data</Label>
              <Popover>
                <PopoverTrigger asChild className="col-span-3">
                  <Button variant="outline" className={cn("w-full justify-start text-left font-normal", !date && "text-muted-foreground") }>
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {date ? format(date, 'dd/MM/yyyy', { locale: ptBR }) : 'Selecione a data'}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar mode="single" selected={date || undefined} onSelect={(d) => d && setDate(d)} captionLayout="dropdown" locale={ptBR} />
                </PopoverContent>
              </Popover>
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
            <Button type="submit" disabled={isSaving}>{isSaving ? 'Salvando...' : 'Salvar'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
