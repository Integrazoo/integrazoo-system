"use client"
import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandInput, CommandList, CommandItem, CommandGroup, CommandEmpty } from "@/components/ui/command";
import { Check, ChevronsUpDown, Loader2, CalendarIcon } from "lucide-react";
import { useRouter } from 'next/navigation';
import { Calendar } from "@/components/ui/calendar";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Bovine } from "@/lib/models/bovine";
import { ReproductiveEvent, createReproductiveEventSchema } from "@/lib/models/reproductive_event";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface EditReproductiveEventModalProps {
  isOpen: boolean;
  onClose: () => void;
  event: ReproductiveEvent | null;
  onEventUpdated?: () => void;
}

export function EditReproductiveEventModal({ isOpen, onClose, event, onEventUpdated }: EditReproductiveEventModalProps) {
  const [bovineSearch, setBovineSearch] = useState("");
  const [foundBovines, setFoundBovines] = useState<Bovine[]>([]);
  const [selectedBovine, setSelectedBovine] = useState<Bovine | null>(null);
  const [eventType, setEventType] = useState<string | undefined>(undefined);
  const [result, setResult] = useState<string | undefined>(undefined);
  const [observation, setObservation] = useState<string>('');
  const [bullEarTag, setBullEarTag] = useState<string>('');
  const [date, setDate] = useState<Date | null>(new Date());
  const [isSaving, setIsSaving] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const router = useRouter();

  useEffect(() => {
    if (!event) {
      setSelectedBovine(null); setEventType(undefined); setResult(''); setBullEarTag(''); setDate(new Date()); return;
    }
    setSelectedBovine({ earTag: event.bovineEarTag, name: '' } as Bovine);
    setEventType(event.eventType as any);
    setResult(event.result || undefined);
    setObservation(event.observation || '');
    setBullEarTag(event.bullEarTag || '');
    setDate(new Date(event.date));
  }, [event]);

  useEffect(() => {
    if (!eventType) return;
    const allowed = eventType === 'diagnóstico de gestação' ? ['positiva', 'negativa', 'inconclusiva'] : eventType === 'parto' ? ['normal', 'cesarea'] : ['positiva','negativa','normal','cesarea','inconclusiva','na'];
    if (result && !allowed.includes(result)) setResult(undefined);
  }, [eventType]);

  const fetchBovines = useCallback(async (searchQuery: string) => {
    setIsSearching(true);
    try {
      const url = searchQuery ? `/api/bovinos?search=${searchQuery}&limit=5` : `/api/bovinos?limit=5`;
      const response = await fetch(url);
      const data = await response.json();
      setFoundBovines(data.data || []);
    } finally { setIsSearching(false); }
  }, []);

  useEffect(() => { if (bovineSearch.length === 0) return; const t = setTimeout(() => fetchBovines(bovineSearch), 300); return () => clearTimeout(t); }, [bovineSearch, fetchBovines]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); if (!event) return; setIsSaving(true);
    try {
      const body: any = {};
      if (selectedBovine?.earTag) body.bovineEarTag = selectedBovine.earTag;
      if (eventType) body.eventType = eventType;
      if (result !== undefined) body.result = result;
      if (bullEarTag !== undefined) body.bullEarTag = bullEarTag;
      if (date) body.date = date;
      if (observation !== undefined) body.observation = observation;
      const validation = createReproductiveEventSchema.partial().safeParse(body);
      if (!validation.success) throw new Error('Dados inválidos');
      const resp = await fetch(`/api/bovinos/reproductive-event?id=${event.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const json = await resp.json(); if (!resp.ok) throw new Error(json.error || 'Falha');
      toast.success('Evento atualizado');
      onEventUpdated?.(); onClose(); router.refresh();
    } catch (err: any) { toast.error(err.message || 'Erro'); } finally { setIsSaving(false); }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle>Editar Evento Reprodutivo</DialogTitle>
          <DialogDescription>Atualize os detalhes do evento.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 py-4">
            <div>
              <div className="flex flex-col gap-2">
                <Label className="text-right">Brinco</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className="w-full justify-between">{selectedBovine ? `${selectedBovine.earTag}` : 'Selecione'}<ChevronsUpDown className="ml-2 h-4 w-4" /></Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-[300px] p-0">
                    <Command>
                      <CommandInput placeholder="Buscar por brinco..." value={bovineSearch} onValueChange={setBovineSearch} />
                      <CommandList>
                        {isSearching && <div className="flex justify-center py-2"><Loader2 className="h-4 w-4 animate-spin" /></div>}
                        <CommandEmpty>Nenhum animal</CommandEmpty>
                        <CommandGroup>
                          {foundBovines.map((b) => (<CommandItem key={b.earTag} onSelect={() => { setSelectedBovine(b); setBovineSearch(''); }}>{b.earTag} - {b.name}</CommandItem>))}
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
                <Select value={eventType} onValueChange={(v) => setEventType(v as any)}>
                  <SelectTrigger className="w-full"><SelectValue placeholder="Tipo" /></SelectTrigger>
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
                <Label className="text-right">Touro</Label>
                <Input className="w-full" value={bullEarTag} onChange={(e) => setBullEarTag(e.target.value)} />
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
                    <Calendar mode="single" selected={date || undefined} onSelect={(d) => d && setDate(d)} captionLayout="dropdown" locale={ptBR} />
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
