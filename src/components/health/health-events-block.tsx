'use client';

import { useState, useEffect, useCallback } from 'react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import {
  ResponsiveRecordList,
  RecordListColumn,
} from '@/components/ui/responsive-record-list';
import {
  CalendarIcon,
  Edit2,
  Loader2,
  Plus,
  ShieldCheck,
  Syringe,
  Trash2,
  Pill,
  Stethoscope,
  FlaskConical,
  ActivitySquare,
  HelpCircle,
} from 'lucide-react';

import { cn } from '@/lib/utils';
import { HealthEvent, HealthEventType, createHealthEventSchema } from '@/lib/models/health_event';

// ─── helpers ────────────────────────────────────────────────────────────────

const EVENT_TYPE_LABELS: Record<HealthEventType, string> = {
  'vacinação': 'Vacinação',
  'vermifugação': 'Vermifugação',
  'tratamento': 'Tratamento',
  'exame': 'Exame',
  'consulta veterinária': 'Consulta Veterinária',
  'outro': 'Outro',
};

const EVENT_TYPE_ICONS: Record<HealthEventType, React.ReactNode> = {
  'vacinação': <Syringe className="h-3.5 w-3.5" />,
  'vermifugação': <Pill className="h-3.5 w-3.5" />,
  'tratamento': <ActivitySquare className="h-3.5 w-3.5" />,
  'exame': <FlaskConical className="h-3.5 w-3.5" />,
  'consulta veterinária': <Stethoscope className="h-3.5 w-3.5" />,
  'outro': <HelpCircle className="h-3.5 w-3.5" />,
};

const EVENT_TYPE_COLORS: Record<HealthEventType, string> = {
  'vacinação': 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300',
  'vermifugação': 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
  'tratamento': 'bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300',
  'exame': 'bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300',
  'consulta veterinária': 'bg-teal-100 text-teal-800 dark:bg-teal-900/40 dark:text-teal-300',
  'outro': 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300',
};

function EventTypeBadge({ type }: { type: HealthEventType }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium',
        EVENT_TYPE_COLORS[type],
      )}
    >
      {EVENT_TYPE_ICONS[type]}
      {EVENT_TYPE_LABELS[type]}
    </span>
  );
}

// ─── Empty form state ────────────────────────────────────────────────────────

type FormState = {
  date: Date;
  eventType: HealthEventType | '';
  productName: string;
  dose: string;
  batchNumber: string;
  withdrawalDays: string;
  nextDueDate: Date | undefined;
  observation: string;
};

const emptyForm = (): FormState => ({
  date: new Date(),
  eventType: '',
  productName: '',
  dose: '',
  batchNumber: '',
  withdrawalDays: '',
  nextDueDate: undefined,
  observation: '',
});

// ─── Main Component ──────────────────────────────────────────────────────────

interface HealthEventsBlockProps {
  bovineEarTag: string;
}

export default function HealthEventsBlock({ bovineEarTag }: HealthEventsBlockProps) {
  const [events, setEvents] = useState<HealthEvent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<HealthEvent | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [form, setForm] = useState<FormState>(emptyForm());

  const fetchEvents = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/bovinos/saude?earTag=${encodeURIComponent(bovineEarTag)}&limit=100`);
      const json = await res.json();
      setEvents(json.data ?? []);
    } catch {
      toast.error('Falha ao carregar eventos sanitários.');
    } finally {
      setIsLoading(false);
    }
  }, [bovineEarTag]);

  useEffect(() => { fetchEvents(); }, [fetchEvents]);

  // ── Open add dialog ──────────────────────────────────────────────────────

  const openAdd = () => {
    setForm(emptyForm());
    setEditingEvent(null);
    setIsAddOpen(true);
  };

  // ── Open edit dialog ─────────────────────────────────────────────────────

  const openEdit = (event: HealthEvent) => {
    setForm({
      date: new Date(event.date),
      eventType: event.eventType,
      productName: event.productName ?? '',
      dose: event.dose ?? '',
      batchNumber: event.batchNumber ?? '',
      withdrawalDays: event.withdrawalDays != null ? String(event.withdrawalDays) : '',
      nextDueDate: event.nextDueDate ? new Date(event.nextDueDate) : undefined,
      observation: event.observation ?? '',
    });
    setEditingEvent(event);
    setIsAddOpen(true);
  };

  // ── Submit ───────────────────────────────────────────────────────────────

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.eventType) { toast.error('Tipo do evento é obrigatório'); return; }

    const body = {
      date: form.date,
      eventType: form.eventType,
      productName: form.productName || null,
      dose: form.dose || null,
      batchNumber: form.batchNumber || null,
      withdrawalDays: form.withdrawalDays ? parseInt(form.withdrawalDays, 10) : null,
      nextDueDate: form.nextDueDate ?? null,
      observation: form.observation || null,
      bovineEarTag,
    };

    const validation = createHealthEventSchema.safeParse(body);
    if (!validation.success) {
      toast.error('Dados inválidos. Verifique o formulário.');
      return;
    }

    setIsSaving(true);
    try {
      const url = editingEvent ? `/api/bovinos/saude?id=${editingEvent.id}` : '/api/bovinos/saude';
      const method = editingEvent ? 'PUT' : 'POST';
      const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Falha ao salvar');
      }
      toast.success(editingEvent ? 'Evento atualizado!' : 'Evento registrado!');
      setIsAddOpen(false);
      await fetchEvents();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Erro ao salvar');
    } finally {
      setIsSaving(false);
    }
  };

  // ── Delete ───────────────────────────────────────────────────────────────

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/bovinos/saude?id=${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Falha ao excluir');
      toast.success('Evento excluído');
      await fetchEvents();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Erro ao excluir');
    }
  };

  // ─────────────────────────────────────────────────────────────────────────

  return (
    <>
      <Card className="overflow-hidden">
        <CardHeader className="bg-muted/30 border-b flex flex-row items-center justify-between py-4 gap-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <ShieldCheck className="h-4 w-4" />
            </div>
            Sanidade
          </CardTitle>
          <Button size="sm" className="shrink-0" onClick={openAdd}>
            <Plus className="h-4 w-4 mr-1.5" />
            Registrar
          </Button>
        </CardHeader>

        <CardContent className="pt-6">
          {isLoading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : events.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-12 text-center">
              <div className="rounded-full bg-muted/50 p-4">
                <ShieldCheck className="h-8 w-8 text-muted-foreground/40" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-medium text-muted-foreground">
                  Nenhum evento sanitário registrado
                </p>
                <p className="text-xs text-muted-foreground/70 max-w-xs">
                  Registre vacinas, vermifugações, tratamentos e consultas veterinárias.
                </p>
              </div>
              <Button variant="outline" size="sm" onClick={openAdd} className="mt-1">
                <Plus className="h-3.5 w-3.5 mr-1.5" /> Registrar primeiro evento
              </Button>
            </div>
          ) : (
            <ResponsiveRecordList
              columns={[
                {
                  key: 'date',
                  label: 'Data',
                  mobileVisible: true,
                  renderCell: (ev: HealthEvent) => (
                    <span className="whitespace-nowrap tabular-nums">
                      {format(new Date(ev.date), 'dd/MM/yyyy', { locale: ptBR })}
                    </span>
                  ),
                },
                {
                  key: 'eventType',
                  label: 'Tipo',
                  mobileVisible: true,
                  renderCell: (ev: HealthEvent) => (
                    <EventTypeBadge type={ev.eventType} />
                  ),
                },
                {
                  key: 'productName',
                  label: 'Produto',
                  mobileVisible: true,
                  renderCell: (ev: HealthEvent) => (
                    <span className="text-foreground/90">
                      {ev.productName ?? '—'}
                    </span>
                  ),
                },
                {
                  key: 'dose',
                  label: 'Dose',
                  mobileVisible: false,
                  renderCell: (ev: HealthEvent) => (
                    <span className="text-muted-foreground">
                      {ev.dose ?? '—'}
                    </span>
                  ),
                },
                {
                  key: 'nextDueDate',
                  label: 'Próxima dose',
                  mobileVisible: false,
                  renderCell: (ev: HealthEvent) => (
                    <span className="whitespace-nowrap tabular-nums text-muted-foreground">
                      {ev.nextDueDate
                        ? format(new Date(ev.nextDueDate), 'dd/MM/yyyy', {
                            locale: ptBR,
                          })
                        : '—'}
                    </span>
                  ),
                },
              ] as RecordListColumn<HealthEvent>[]}
              data={events}
              keyExtractor={(ev) => ev.id ?? crypto.randomUUID()}
              actions={(ev) => (
                <>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-muted-foreground hover:text-primary hover:bg-primary/10"
                    onClick={() => openEdit(ev)}
                    aria-label="Editar evento"
                  >
                    <Edit2 className="h-4 w-4" />
                  </Button>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                        aria-label="Excluir evento"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>
                          Excluir evento sanitário?
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                          Esta ação não pode ser desfeita.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction
                          className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                          onClick={() => ev.id && handleDelete(ev.id)}
                        >
                          Excluir
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </>
              )}
            />
          )}
        </CardContent>
      </Card>

      {/* ── Add / Edit Dialog ─────────────────────────────────────────────── */}
      <Dialog open={isAddOpen} onOpenChange={(open) => { if (!isSaving) setIsAddOpen(open); }}>
        <DialogContent className="sm:max-w-[520px]">
          <DialogHeader>
            <DialogTitle>{editingEvent ? 'Editar Evento Sanitário' : 'Registrar Evento Sanitário'}</DialogTitle>
            <DialogDescription>Preencha os dados do procedimento realizado.</DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit}>
            <div className="grid gap-4 py-4">
              {/* Row: Date + Type */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Data *</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        type="button"
                        variant="outline"
                        className={cn('w-full justify-start text-left font-normal', !form.date && 'text-muted-foreground')}
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {form.date ? format(form.date, 'dd/MM/yyyy') : 'Selecionar'}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={form.date}
                        onSelect={(d) => d && setForm((f) => ({ ...f, date: d }))}
                        locale={ptBR}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                </div>

                <div className="space-y-1.5">
                  <Label>Tipo *</Label>
                  <Select value={form.eventType} onValueChange={(v) => setForm((f) => ({ ...f, eventType: v as HealthEventType }))}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecionar..." />
                    </SelectTrigger>
                    <SelectContent>
                      {(Object.keys(EVENT_TYPE_LABELS) as HealthEventType[]).map((t) => (
                        <SelectItem key={t} value={t}>{EVENT_TYPE_LABELS[t]}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Product + Dose */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Produto / Vacina</Label>
                  <Input
                    placeholder="ex: Aftosa Bivalente"
                    value={form.productName}
                    onChange={(e) => setForm((f) => ({ ...f, productName: e.target.value }))}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Dose</Label>
                  <Input
                    placeholder="ex: 2 ml"
                    value={form.dose}
                    onChange={(e) => setForm((f) => ({ ...f, dose: e.target.value }))}
                  />
                </div>
              </div>

              {/* Batch + Withdrawal */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Lote</Label>
                  <Input
                    placeholder="Número do lote"
                    value={form.batchNumber}
                    onChange={(e) => setForm((f) => ({ ...f, batchNumber: e.target.value }))}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Carência (dias)</Label>
                  <Input
                    type="number"
                    min={0}
                    placeholder="0"
                    value={form.withdrawalDays}
                    onChange={(e) => setForm((f) => ({ ...f, withdrawalDays: e.target.value }))}
                  />
                </div>
              </div>

              {/* Next due date */}
              <div className="space-y-1.5">
                <Label>Próxima dose / Retorno</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      type="button"
                      variant="outline"
                      className={cn('w-full justify-start text-left font-normal', !form.nextDueDate && 'text-muted-foreground')}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {form.nextDueDate ? format(form.nextDueDate, 'dd/MM/yyyy') : 'Não agendada'}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={form.nextDueDate}
                      onSelect={(d) => setForm((f) => ({ ...f, nextDueDate: d ?? undefined }))}
                      locale={ptBR}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
              </div>

              {/* Observation */}
              <div className="space-y-1.5">
                <Label>Observação</Label>
                <Textarea
                  placeholder="Anotações adicionais..."
                  value={form.observation}
                  onChange={(e) => setForm((f) => ({ ...f, observation: e.target.value }))}
                  rows={3}
                />
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsAddOpen(false)} disabled={isSaving}>
                Cancelar
              </Button>
              <Button type="submit" disabled={isSaving}>
                {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {editingEvent ? 'Salvar alterações' : 'Registrar evento'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
