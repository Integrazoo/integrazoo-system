"use client"
import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
// Select is already used from the Select import below (keep single import)
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from "@/components/ui/select";
import { Command, CommandInput, CommandList, CommandItem, CommandGroup, CommandEmpty } from "@/components/ui/command";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { Check, ChevronsUpDown, Loader2, CalendarIcon } from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Bovine } from "@/lib/models/bovine";
import { createReproductiveEventSchema } from "@/lib/models/reproductive_event";
import { useRouter } from 'next/navigation';
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

interface AddReproductiveEventModalProps {
  isOpen: boolean;
  onClose: () => void;
  onEventAdded?: () => void;
}

export function AddReproductiveEventModal({ isOpen, onClose, onEventAdded }: AddReproductiveEventModalProps) {
  const [bovineSearch, setBovineSearch] = useState("");
  const [foundBovines, setFoundBovines] = useState<Bovine[]>([]);
  const [selectedBovine, setSelectedBovine] = useState<Bovine | null>(null);
  const [eventType, setEventType] = useState<string | undefined>(undefined);
  const [result, setResult] = useState<string | undefined>(undefined);
  const [observation, setObservation] = useState<string>("");
  const [bullEarTag, setBullEarTag] = useState<string>("");
  const [date, setDate] = useState<Date | undefined>(new Date());
  const [isSearching, setIsSearching] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const router = useRouter();

  const fetchBovines = useCallback(async (searchQuery: string) => {
    setIsSearching(true);
    try {
      const url = searchQuery ? `/api/bovinos?search=${searchQuery}&limit=5` : `/api/bovinos?limit=5`;
      const response = await fetch(url);
      const data = await response.json();
      setFoundBovines(data.data || []);
    } finally { setIsSearching(false); }
  }, []);

  useEffect(() => {
    if (!eventType) return;
    const allowed = eventType === 'diagnóstico de gestação' ? ['positiva', 'negativa', 'inconclusiva'] : eventType === 'parto' ? ['normal', 'cesarea'] : ['positiva','negativa','normal','cesarea','inconclusiva','na'];
    if (result && !allowed.includes(result)) setResult(undefined);
  }, [eventType]);

  useEffect(() => {
    if (!bovineSearch) return;
    const t = setTimeout(() => fetchBovines(bovineSearch), 300);
    return () => clearTimeout(t);
  }, [bovineSearch, fetchBovines]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBovine || !eventType) { toast.error('Brinco e Tipo do evento são obrigatórios'); return; }
    setIsSaving(true);
    try {
      const body = { bovineEarTag: selectedBovine.earTag, date, eventType, result: result || undefined, observation: observation || undefined, bullEarTag: bullEarTag || undefined };
          const validation = createReproductiveEventSchema.safeParse(body);
      if (!validation.success) {
        toast.error('Dados do formulário inválidos');
        setIsSaving(false);
        return;
      }
      const response = await fetch('/api/bovinos/reproductive-event', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const resp = await response.json();
      if (!response.ok) throw new Error(resp.error || 'Falha ao criar evento');
      toast.success('Evento reprodutivo registrado');
      onEventAdded?.();
      try { window.dispatchEvent(new CustomEvent('reproduction:created', { detail: { event: resp } })); } catch(e) {}
      router.refresh();
      onClose();
    } catch (err: any) { toast.error(err.message || 'Erro'); }
    finally { setIsSaving(false); }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>Registrar Evento Reprodutivo</DialogTitle>
          <DialogDescription>Informe os detalhes do evento.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 py-4">
            <div>
              <div className="flex flex-col gap-2">
                <Label className="text-right">Animal</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className="w-full justify-between">{selectedBovine ? `${selectedBovine.earTag} - ${selectedBovine.name || ''}` : 'Selecione ou busque...'}<ChevronsUpDown className="ml-2 h-4 w-4" /></Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-[300px] p-0">
                  <Command>
                    <CommandInput placeholder="Buscar por brinco ou nome..." value={bovineSearch} onValueChange={setBovineSearch} />
                    <CommandList>
                      {isSearching && (<div className="flex justify-center py-2"> <Loader2 className="h-4 w-4 animate-spin" /> </div>)}
                      <CommandEmpty>Nenhum animal.</CommandEmpty>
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
              <div className="h-[18px] text-center text-sm text-red-500">&nbsp;</div>
            </div>
            <div>
              <div className="flex flex-col gap-2">
                <Label className="text-right">Tipo</Label>
                <Select value={eventType} onValueChange={(v) => setEventType(v)}>
                  <SelectTrigger className="w-full"><SelectValue placeholder="Tipo de evento" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="inseminação">Inseminação</SelectItem>
                  <SelectItem value="monta">Monta</SelectItem>
                  <SelectItem value="diagnóstico de gestação">Diagnóstico de gestação</SelectItem>
                  <SelectItem value="parto">Parto</SelectItem>
                </SelectContent>
                </Select>
              </div>
              <div className="h-[18px] text-center text-sm text-red-500">&nbsp;</div>
            </div>
            <div>
              <div className="flex flex-col gap-2">
                <Label className="text-right">Resultado</Label>
                <Select value={result} onValueChange={(v) => setResult(v)}>
                  <SelectTrigger className="w-full"><SelectValue placeholder="Resultado" /></SelectTrigger>
                  <SelectContent>
                    {/* Options changed based on eventType below */}
                    {eventType === 'diagnóstico de gestação' ? (
                      <>
                        <SelectItem value="positiva">Positiva</SelectItem>
                        <SelectItem value="negativa">Negativa</SelectItem>
                        <SelectItem value="inconclusiva">Inconclusiva</SelectItem>
                      </>
                    ) : eventType === 'parto' ? (
                      <>
                        <SelectItem value="normal">Normal</SelectItem>
                        <SelectItem value="cesarea">Cesárea</SelectItem>
                      </>
                    ) : (
                      <>
                        <SelectItem value="positiva">Positiva</SelectItem>
                        <SelectItem value="negativa">Negativa</SelectItem>
                        <SelectItem value="normal">Normal</SelectItem>
                        <SelectItem value="cesarea">Cesárea</SelectItem>
                        <SelectItem value="inconclusiva">Inconclusiva</SelectItem>
                        <SelectItem value="na">N/A</SelectItem>
                      </>
                    )}
                  </SelectContent>
                </Select>
              </div>
              <div className="h-[18px] text-center text-sm text-red-500">&nbsp;</div>
            </div>
            <div>
              <div className="flex flex-col gap-2">
                <Label className="text-right">Touro (opcional)</Label>
                <Input value={bullEarTag} onChange={(e) => setBullEarTag(e.target.value)} className="w-full" />
              </div>
              <div className="h-[18px] text-center text-sm text-red-500">&nbsp;</div>
            </div>
            <div>
              <div className="flex flex-col gap-2">
                <Label className="text-right">Observação (opcional)</Label>
                <Textarea value={observation} onChange={(e) => setObservation(e.target.value)} className="w-full" rows={3} placeholder="Notas adicionais sobre o evento" />
              </div>
              <div className="h-[18px] text-center text-sm text-red-500">&nbsp;</div>
            </div>
            <div>
              <div className="flex flex-col gap-2">
                <Label className="text-right">Data</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className={cn('w-full justify-start text-left', !date && 'text-muted-foreground')}> <CalendarIcon className="mr-2 h-4 w-4" /> {date ? format(date, 'dd/MM/yyyy', { locale: ptBR }) : 'Selecione'} </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                  <Calendar mode="single" selected={date} onSelect={(d) => d && setDate(d)} captionLayout="dropdown" locale={ptBR} />
                </PopoverContent>
                </Popover>
              </div>
              <div className="h-[18px] text-center text-sm text-red-500">&nbsp;</div>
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
