'use client';

import { useState, useEffect, useCallback } from 'react';
import { Resolver, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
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
import { Loader2, Plus, Edit2, Trash2, Syringe } from 'lucide-react';
import { EmptyState } from '@/components/ui/empty-state';
import { cn } from '@/lib/utils';

import { HealthEventType } from '@/lib/models/health_event';
import {
  SanitaryProtocol,
  SanitaryProtocolForm,
  sanitaryProtocolFormSchema,
  ProtocolAudience,
} from '@/lib/models/sanitary_protocol';

// ── labels ──────────────────────────────────────────────────────────────────

const EVENT_TYPE_LABELS: Record<HealthEventType, string> = {
  'vacinação': 'Vacinação',
  'vermifugação': 'Vermifugação',
  'tratamento': 'Tratamento',
  'exame': 'Exame',
  'consulta veterinária': 'Consulta Veterinária',
  'outro': 'Outro',
};

const AUDIENCE_LABELS: Record<ProtocolAudience, string> = {
  'todos': 'Todos',
  'machos': 'Machos',
  'fêmeas': 'Fêmeas',
  'bezerros': 'Bezerros',
  'novilhas': 'Novilhas',
};

// Default age windows the audience radio prefills (stays editable).
const AUDIENCE_AGE_DEFAULTS: Partial<Record<ProtocolAudience, { min: number | null; max: number | null }>> = {
  bezerros: { min: null, max: 12 },
  novilhas: { min: 12, max: 24 },
};

const MONTHS = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

const defaultValues: SanitaryProtocolForm = {
  name: '',
  eventType: 'vacinação',
  productName: '',
  audience: 'todos',
  minAgeMonths: null,
  maxAgeMonths: null,
  scheduleType: 'intervalo',
  intervalDays: 365,
  scheduleMonths: null,
  graceDays: 15,
  withdrawalDays: null,
  active: true,
  observation: '',
};

// ── component ─────────────────────────────────────────────────────────────────

interface ProtocolManagerModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Fired after any create / edit / delete so the caller can refetch compliance. */
  onChanged?: () => void;
}

export function ProtocolManagerModal({ open, onOpenChange, onChanged }: ProtocolManagerModalProps) {
  const [protocols, setProtocols] = useState<SanitaryProtocol[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors },
  } = useForm<SanitaryProtocolForm>({
    resolver: zodResolver(sanitaryProtocolFormSchema) as Resolver<SanitaryProtocolForm>,
    defaultValues,
  });

  const audience = watch('audience');
  const scheduleType = watch('scheduleType');
  const scheduleMonths = watch('scheduleMonths') ?? [];
  const active = watch('active');

  const fetchProtocols = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/bovinos/saude/protocolos');
      if (!res.ok) throw new Error('Falha ao carregar');
      const json = await res.json();
      setProtocols(json.data ?? []);
    } catch {
      toast.error('Falha ao carregar protocolos.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open) {
      fetchProtocols();
      setShowForm(false);
      setEditingId(null);
    }
  }, [open, fetchProtocols]);

  const openCreate = () => {
    reset(defaultValues);
    setEditingId(null);
    setShowForm(true);
  };

  const openEdit = (p: SanitaryProtocol) => {
    reset({
      name: p.name,
      eventType: p.eventType,
      productName: p.productName ?? '',
      audience: p.audience,
      minAgeMonths: p.minAgeMonths ?? null,
      maxAgeMonths: p.maxAgeMonths ?? null,
      scheduleType: p.scheduleType,
      intervalDays: p.intervalDays ?? null,
      scheduleMonths: p.scheduleMonths ?? null,
      graceDays: p.graceDays,
      withdrawalDays: p.withdrawalDays ?? null,
      active: p.active,
      observation: p.observation ?? '',
    });
    setEditingId(p.id ?? null);
    setShowForm(true);
  };

  const handleAudienceChange = (value: ProtocolAudience) => {
    setValue('audience', value);
    const ages = AUDIENCE_AGE_DEFAULTS[value];
    if (ages) {
      setValue('minAgeMonths', ages.min);
      setValue('maxAgeMonths', ages.max);
    }
  };

  const handleScheduleTypeChange = (value: 'intervalo' | 'calendario') => {
    setValue('scheduleType', value);
    if (value === 'intervalo') {
      setValue('scheduleMonths', null);
      setValue('intervalDays', watch('intervalDays') ?? 365);
    } else {
      setValue('intervalDays', null);
      setValue('scheduleMonths', watch('scheduleMonths') ?? []);
    }
  };

  const toggleMonth = (month: number) => {
    const current = watch('scheduleMonths') ?? [];
    const next = current.includes(month)
      ? current.filter((m) => m !== month)
      : [...current, month].sort((a, b) => a - b);
    setValue('scheduleMonths', next);
  };

  const onSubmit = async (data: SanitaryProtocolForm) => {
    setIsSaving(true);
    try {
      const body = {
        ...data,
        productName: data.productName || null,
        observation: data.observation || null,
      };
      const res = editingId
        ? await fetch(`/api/bovinos/saude/protocolos?id=${editingId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
          })
        : await fetch('/api/bovinos/saude/protocolos', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
          });
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        throw new Error(err?.error || 'Falha ao salvar');
      }
      toast.success(editingId ? 'Protocolo atualizado!' : 'Protocolo criado!');
      setShowForm(false);
      setEditingId(null);
      await fetchProtocols();
      onChanged?.();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Erro ao salvar');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/bovinos/saude/protocolos?id=${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Falha ao excluir');
      toast.success('Protocolo excluído');
      await fetchProtocols();
      onChanged?.();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Erro ao excluir');
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!isSaving) onOpenChange(o); }}>
      <DialogContent className="sm:max-w-[560px] max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Protocolos sanitários</DialogTitle>
          <DialogDescription>
            Defina campanhas e intervalos do rebanho (aftosa, vermífugo, etc.).
          </DialogDescription>
        </DialogHeader>

        {showForm ? (
          <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4 py-2">
            {/* Name + event type */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Nome *</Label>
                <Input placeholder="Ex.: Aftosa anual" {...register('name')} />
                {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
              </div>
              <div className="space-y-1.5">
                <Label>Tipo *</Label>
                <Select value={watch('eventType')} onValueChange={(v) => setValue('eventType', v as HealthEventType)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {(Object.keys(EVENT_TYPE_LABELS) as HealthEventType[]).map((t) => (
                      <SelectItem key={t} value={t}>{EVENT_TYPE_LABELS[t]}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Audience */}
            <div className="space-y-1.5">
              <Label>Público-alvo</Label>
              <div className="flex flex-wrap gap-1.5">
                {(Object.keys(AUDIENCE_LABELS) as ProtocolAudience[]).map((a) => (
                  <button
                    key={a}
                    type="button"
                    onClick={() => handleAudienceChange(a)}
                    className={cn(
                      'rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                      audience === a
                        ? 'bg-primary border-primary text-primary-foreground'
                        : 'bg-white border-border text-muted-foreground hover:bg-muted/50',
                    )}
                  >
                    {AUDIENCE_LABELS[a]}
                  </button>
                ))}
              </div>
            </div>

            {/* Age window */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Idade mín. (meses)</Label>
                <Input
                  type="number"
                  min={0}
                  placeholder="—"
                  {...register('minAgeMonths', { setValueAs: (v) => (v === '' || v == null ? null : Number(v)) })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Idade máx. (meses)</Label>
                <Input
                  type="number"
                  min={0}
                  placeholder="—"
                  {...register('maxAgeMonths', { setValueAs: (v) => (v === '' || v == null ? null : Number(v)) })}
                />
              </div>
            </div>

            {/* Schedule toggle */}
            <div className="space-y-1.5">
              <Label>Agendamento</Label>
              <div className="flex gap-1.5">
                {(['intervalo', 'calendario'] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => handleScheduleTypeChange(s)}
                    className={cn(
                      'flex-1 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors',
                      scheduleType === s
                        ? 'bg-primary border-primary text-primary-foreground'
                        : 'bg-white border-border text-muted-foreground hover:bg-muted/50',
                    )}
                  >
                    {s === 'intervalo' ? 'Intervalo' : 'Calendário'}
                  </button>
                ))}
              </div>
            </div>

            {scheduleType === 'intervalo' ? (
              <div className="space-y-1.5">
                <Label>Intervalo (dias) *</Label>
                <Input
                  type="number"
                  min={1}
                  placeholder="Ex.: 365"
                  {...register('intervalDays', { setValueAs: (v) => (v === '' || v == null ? null : Number(v)) })}
                />
                {errors.intervalDays && <p className="text-xs text-destructive">{errors.intervalDays.message}</p>}
              </div>
            ) : (
              <div className="space-y-1.5">
                <Label>Meses da campanha *</Label>
                <div className="flex flex-wrap gap-1.5">
                  {MONTHS.map((label, i) => {
                    const month = i + 1;
                    const active = scheduleMonths.includes(month);
                    return (
                      <button
                        key={month}
                        type="button"
                        onClick={() => toggleMonth(month)}
                        className={cn(
                          'rounded-md border px-2.5 py-1 text-xs font-medium transition-colors w-12',
                          active
                            ? 'bg-primary border-primary text-primary-foreground'
                            : 'bg-white border-border text-muted-foreground hover:bg-muted/50',
                        )}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
                {errors.scheduleMonths && <p className="text-xs text-destructive">{errors.scheduleMonths.message}</p>}
              </div>
            )}

            {/* Product */}
            <div className="space-y-1.5">
              <Label>Produto padrão</Label>
              <Input placeholder="Ex.: Aftosa Bivalente" {...register('productName')} />
            </div>

            {/* Grace + withdrawal */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Tolerância (dias)</Label>
                <Input
                  type="number"
                  min={0}
                  {...register('graceDays', { setValueAs: (v) => (v === '' || v == null ? 0 : Number(v)) })}
                />
                <p className="text-[11px] text-muted-foreground">Dias de folga antes de marcar como atrasado.</p>
              </div>
              <div className="space-y-1.5">
                <Label>Carência (dias)</Label>
                <Input
                  type="number"
                  min={0}
                  placeholder="—"
                  {...register('withdrawalDays', { setValueAs: (v) => (v === '' || v == null ? null : Number(v)) })}
                />
                <p className="text-[11px] text-muted-foreground">Período sem vender leite/carne após o manejo.</p>
              </div>
            </div>

            {/* Active toggle */}
            <div className="space-y-1.5">
              <Label>Situação</Label>
              <div className="flex gap-1.5">
                {([true, false] as const).map((val) => (
                  <button
                    key={String(val)}
                    type="button"
                    onClick={() => setValue('active', val)}
                    className={cn(
                      'flex-1 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors',
                      active === val
                        ? 'bg-primary border-primary text-primary-foreground'
                        : 'bg-white border-border text-muted-foreground hover:bg-muted/50',
                    )}
                  >
                    {val ? 'Ativo' : 'Inativo'}
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-muted-foreground">
                Protocolos inativos não aparecem no calendário sanitário.
              </p>
            </div>

            {/* Observation */}
            <div className="space-y-1.5">
              <Label>Observação</Label>
              <Textarea rows={2} placeholder="Notas..." {...register('observation')} />
            </div>

            <DialogFooter className="gap-2">
              <Button type="button" variant="outline" onClick={() => setShowForm(false)} disabled={isSaving}>
                Voltar
              </Button>
              <Button type="submit" disabled={isSaving}>
                {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {editingId ? 'Salvar alterações' : 'Criar protocolo'}
              </Button>
            </DialogFooter>
          </form>
        ) : (
          <div className="py-2">
            <div className="flex justify-end mb-3">
              <Button size="sm" onClick={openCreate}>
                <Plus className="h-4 w-4 mr-1.5" /> Novo protocolo
              </Button>
            </div>

            {isLoading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            ) : protocols.length === 0 ? (
              <EmptyState
                icon={Syringe}
                title="Nenhum protocolo cadastrado"
                description="Crie o primeiro protocolo para o sistema acompanhar quem precisa de manejo."
                action={
                  <Button variant="outline" size="sm" onClick={openCreate}>
                    <Plus className="h-3.5 w-3.5 mr-1.5" /> Novo protocolo
                  </Button>
                }
              />
            ) : (
              <ul className="divide-y">
                {protocols.map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-3 py-2.5">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-sm font-medium truncate">{p.name}</span>
                        {!p.active && (
                          <Badge variant="outline" className="text-[10px] bg-slate-50 text-slate-500">inativo</Badge>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground truncate">
                        {EVENT_TYPE_LABELS[p.eventType]} · {AUDIENCE_LABELS[p.audience]}
                        {p.scheduleType === 'intervalo'
                          ? ` · a cada ${p.intervalDays}d`
                          : ` · meses ${(p.scheduleMonths ?? []).map((m) => MONTHS[m - 1]).join(', ')}`}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-muted-foreground hover:text-primary hover:bg-primary/10"
                        onClick={() => openEdit(p)}
                        aria-label="Editar protocolo"
                      >
                        <Edit2 className="h-4 w-4" />
                      </Button>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                            aria-label="Excluir protocolo"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Excluir protocolo?</AlertDialogTitle>
                            <AlertDialogDescription>Esta ação não pode ser desfeita.</AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                            <AlertDialogAction
                              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                              onClick={() => p.id && handleDelete(p.id)}
                            >
                              Excluir
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
