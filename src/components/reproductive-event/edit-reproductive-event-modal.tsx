"use client"
import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandInput, CommandList, CommandItem, CommandGroup, CommandEmpty } from "@/components/ui/command";
import { Check, ChevronsUpDown, Loader2, CalendarIcon, HeartPulse, X } from "lucide-react";
import { useRouter } from 'next/navigation';
import { EarTag } from "@/components/landing/marks";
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
      toast.success('Evento atualizado', {
        description: selectedBovine?.earTag ? `Brinco ${selectedBovine.earTag}` : undefined,
      });
      onEventUpdated?.(); onClose(); router.refresh();
    } catch (err: any) { toast.error(err.message || 'Erro'); } finally { setIsSaving(false); }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <HeartPulse className="h-5 w-5 text-primary" />
            Editar evento reprodutivo
          </DialogTitle>
          <DialogDescription>Atualize os detalhes deste evento.</DialogDescription>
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
                    <ChevronsUpDown className="ml-2 h-4 w-4 opacity-50" />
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
                          <CommandItem key={b.earTag} value={[b.earTag, b.name].filter(Boolean).join(' ')} onSelect={() => { setSelectedBovine(b); setBovineSearch(''); }}>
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

          {/* Date + Type */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-sm font-semibold">Data</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className={cn('h-11 w-full justify-start text-left font-normal', !date && 'text-muted-foreground')}>
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {date ? format(date, 'dd/MM/yyyy', { locale: ptBR }) : 'Selecione'}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar mode="single" selected={date || undefined} onSelect={(d) => d && setDate(d)} captionLayout="dropdown" locale={ptBR} />
                </PopoverContent>
              </Popover>
            </div>
            <div className="space-y-1.5">
              <Label className="text-sm font-semibold">Tipo</Label>
              <Select value={eventType} onValueChange={(v) => setEventType(v as any)}>
                <SelectTrigger className="h-11 w-full"><SelectValue placeholder="Tipo" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="inseminação">Inseminação</SelectItem>
                  <SelectItem value="monta">Monta</SelectItem>
                  <SelectItem value="diagnóstico de gestação">Diagnóstico de gestação</SelectItem>
                  <SelectItem value="parto">Parto</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Result + Bull */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-sm font-semibold">Resultado</Label>
              <Select value={result} onValueChange={(v) => setResult(v)} disabled={!eventType}>
                <SelectTrigger className="h-11 w-full"><SelectValue placeholder="Resultado" /></SelectTrigger>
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
            <div className="space-y-1.5">
              <Label className="text-sm font-semibold">
                Touro <span className="text-xs text-muted-foreground font-normal">(opcional)</span>
              </Label>
              <Input className="h-11 tabular-nums" placeholder="Ex.: T-204" value={bullEarTag} onChange={(e) => setBullEarTag(e.target.value)} />
            </div>
          </div>

          {/* Observation */}
          <div className="space-y-1.5">
            <Label className="text-sm font-semibold">
              Observação <span className="text-xs text-muted-foreground font-normal">(opcional)</span>
            </Label>
            <Textarea value={observation} onChange={(e) => setObservation(e.target.value)} className="resize-none" rows={3} placeholder="Notas adicionais sobre o evento…" />
          </div>

          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" size="lg" onClick={onClose}>Cancelar</Button>
            <Button type="submit" size="lg" disabled={isSaving}>
              {isSaving ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Salvando…</> : 'Salvar evento'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
