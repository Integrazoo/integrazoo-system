"use client"
import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from "@/components/ui/select";
import { Command, CommandInput, CommandList, CommandItem, CommandGroup, CommandEmpty } from "@/components/ui/command";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { Check, ChevronsUpDown, Loader2, CalendarIcon, X } from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Bovine } from "@/lib/models/bovine";
import { createReproductiveEventSchema } from "@/lib/models/reproductive_event";
import { queuedFetch, mintId, putMirrorMany, searchMirror } from "@/lib/offline/outbox";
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
  const [searchOpen, setSearchOpen] = useState(false);
  // UUID minted ONCE when the modal opens; reused on every retry.
  const [requestId, setRequestId] = useState<string>(() => mintId());
  const router = useRouter();

  const fetchBovines = useCallback(async (searchQuery: string) => {
    setIsSearching(true);
    try {
      // Offline branch: filter the local herd mirror instead of fetching.
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        const rows = await searchMirror(searchQuery, 5);
        setFoundBovines(rows.map((r) => ({ ...r } as unknown as Bovine)));
        return;
      }
      const url = searchQuery ? `/api/bovinos?search=${searchQuery}&limit=5` : `/api/bovinos?limit=5`;
      const response = await fetch(url);
      const data = await response.json();
      const list: Bovine[] = data.data || [];
      setFoundBovines(list);
      void putMirrorMany(
        list.map((b) => ({
          earTag: b.earTag,
          name: b.name ?? null,
          sex: b.sex ?? null,
          status: b.status ?? null,
        })),
      );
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

  // Mint a fresh request id each time the modal opens (capture time).
  useEffect(() => {
    if (isOpen) setRequestId(mintId());
  }, [isOpen]);

  function resetForm() {
    setSelectedBovine(null);
    setBovineSearch('');
    setEventType(undefined);
    setResult(undefined);
    setObservation('');
    setBullEarTag('');
    setDate(new Date());
  }

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBovine || !eventType) { toast.error('Brinco e Tipo do evento são obrigatórios'); return; }
    setIsSaving(true);
    try {
      const body = { id: requestId, bovineEarTag: selectedBovine.earTag, date, eventType, result: result || undefined, observation: observation || undefined, bullEarTag: bullEarTag || undefined };
      const validation = createReproductiveEventSchema.safeParse(body);
      if (!validation.success) {
        toast.error('Dados do formulário inválidos');
        setIsSaving(false);
        return;
      }
      const response = await queuedFetch('/api/bovinos/reproductive-event', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }, 'reproducao');
      const resp = await response.json();
      if (!response.ok) throw new Error(resp.error || 'Falha ao criar evento');
      // Re-mint after a successful non-queued save so a second genuinely-
      // different save in the same open session is not dropped by
      // onConflictDoNothing.
      if (!resp?.queued) setRequestId(mintId());
      toast.success(resp?.queued ? 'Sem conexão — o evento será sincronizado automaticamente.' : 'Evento reprodutivo registrado');
      onEventAdded?.();
      if (!resp?.queued) {
        try { window.dispatchEvent(new CustomEvent('reproduction:created', { detail: { event: resp } })); } catch(e) {}
      }
      router.refresh();
      handleClose();
    } catch (err: any) { toast.error(err.message || 'Erro'); }
    finally { setIsSaving(false); }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle>Registrar Evento Reprodutivo</DialogTitle>
          <DialogDescription>Informe os detalhes do evento reprodutivo.</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5 pt-1">
          {/* Animal */}
          <div className="space-y-1.5">
            <Label>Animal <span className="text-destructive">*</span></Label>
            {selectedBovine ? (
              <div className="flex items-center gap-2 rounded-md border bg-muted/40 px-3 py-2">
                <div className="flex-1 min-w-0">
                  <span className="font-semibold text-sm">{selectedBovine.earTag}</span>
                  {selectedBovine.name && (
                    <span className="text-sm text-muted-foreground ml-2">— {selectedBovine.name}</span>
                  )}
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6 shrink-0"
                  onClick={() => setSelectedBovine(null)}
                  aria-label="Remover seleção"
                >
                  <X className="h-3.5 w-3.5" />
                </Button>
              </div>
            ) : (
              <Popover open={searchOpen} onOpenChange={setSearchOpen}>
                <PopoverTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full justify-between font-normal text-muted-foreground"
                  >
                    Buscar por brinco ou nome…
                    <ChevronsUpDown className="h-4 w-4 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
                  <Command>
                    <CommandInput
                      placeholder="Brinco ou nome..."
                      value={bovineSearch}
                      onValueChange={setBovineSearch}
                    />
                    <CommandList>
                      {isSearching && (
                        <div className="flex justify-center py-3">
                          <Loader2 className="h-4 w-4 animate-spin" />
                        </div>
                      )}
                      <CommandEmpty>Nenhum animal encontrado.</CommandEmpty>
                      <CommandGroup>
                        {foundBovines.map((b) => (
                          <CommandItem
                            key={b.earTag}
                            value={[b.earTag, b.name].filter(Boolean).join(' ')}
                            onSelect={() => {
                              setSelectedBovine(b);
                              setBovineSearch('');
                              setSearchOpen(false);
                            }}
                          >
                            <Check className="mr-2 h-4 w-4 opacity-0" />
                            <span className="font-medium">{b.earTag}</span>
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

          {/* Date + Event Type */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Data <span className="text-destructive">*</span></Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    className={cn('w-full justify-start text-left font-normal', !date && 'text-muted-foreground')}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {date ? format(date, 'dd/MM/yyyy', { locale: ptBR }) : 'Selecione'}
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
            <div className="space-y-1.5">
              <Label>Tipo <span className="text-destructive">*</span></Label>
              <Select value={eventType} onValueChange={setEventType}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Tipo de evento" />
                </SelectTrigger>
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
              <Label>Resultado</Label>
              <Select value={result} onValueChange={setResult} disabled={!eventType}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Resultado" />
                </SelectTrigger>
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
              <Label>
                Touro <span className="text-xs text-muted-foreground font-normal">(opcional)</span>
              </Label>
              <Input
                placeholder="Brinco do touro"
                value={bullEarTag}
                onChange={(e) => setBullEarTag(e.target.value)}
              />
            </div>
          </div>

          {/* Observation */}
          <div className="space-y-1.5">
            <Label>
              Observação <span className="text-xs text-muted-foreground font-normal">(opcional)</span>
            </Label>
            <Textarea
              value={observation}
              onChange={(e) => setObservation(e.target.value)}
              rows={3}
              placeholder="Notas adicionais sobre o evento…"
              className="resize-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="outline" onClick={handleClose}>Cancelar</Button>
            <Button type="submit" disabled={isSaving || !selectedBovine || !eventType}>
              {isSaving
                ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Salvando…</>
                : 'Salvar Evento'
              }
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
