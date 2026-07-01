'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import {
  Loader2,
  CalendarIcon,
  CheckCircle2,
  ChevronRight,
  Syringe,
} from 'lucide-react';

import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetFooter,
} from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

type Bucket = 'overdue' | 'dueSoon' | 'ok' | 'neverDone' | 'idadeDesconhecida';

interface DetailAnimal {
  earTag: string;
  name: string | null;
  daysUntilDue: number | null;
  bucket: Bucket;
}

interface ProtocolDetail {
  id: string;
  name: string;
  eventType: string;
  audience: string;
  productName: string | null;
  scheduleType: 'intervalo' | 'calendario';
  intervalDays: number | null;
  scheduleMonths: number[] | null;
  graceDays: number;
  withdrawalDays: number | null;
  active: boolean;
  counts: {
    total: number;
    overdue: number;
    dueSoon: number;
    ok: number;
    neverDone: number;
    idadeDesconhecida: number;
  };
  nextDueInDays: number | null;
  animals: DetailAnimal[];
}

const EVENT_TYPE_LABELS: Record<string, string> = {
  'vacinação': 'Vacinação',
  'vermifugação': 'Vermifugação',
  'tratamento': 'Tratamento',
  'exame': 'Exame',
  'consulta veterinária': 'Consulta',
  'outro': 'Outro',
};

const AUDIENCE_LABELS: Record<string, string> = {
  'todos': 'Todos',
  'machos': 'Machos',
  'fêmeas': 'Fêmeas',
  'bezerros': 'Bezerros',
  'novilhas': 'Novilhas',
};

const MONTHS = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

// Per-animal badge derived from its bucket + due distance.
function bucketBadge(a: DetailAnimal): { label: string; className: string } {
  switch (a.bucket) {
    case 'overdue':
      return {
        label: a.daysUntilDue != null ? `Atrasado ${Math.abs(a.daysUntilDue)}d` : 'Atrasado',
        className: 'bg-red-100 text-red-700 border-red-200',
      };
    case 'dueSoon':
      return {
        label: a.daysUntilDue === 0 ? 'Hoje' : `Em ${a.daysUntilDue}d`,
        className: 'bg-amber-50 text-amber-700 border-amber-200',
      };
    case 'neverDone':
      return { label: 'Nunca feito', className: 'bg-amber-50 text-amber-700 border-amber-200' };
    case 'idadeDesconhecida':
      return { label: 'Idade?', className: 'bg-slate-50 text-slate-600 border-slate-200' };
    default:
      return {
        label: a.daysUntilDue != null ? `Em ${a.daysUntilDue}d` : 'Em dia',
        className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      };
  }
}

// Filter pills shown above the list. "needs" groups every actionable bucket.
type FilterKey = 'needs' | 'overdue' | 'dueSoon' | 'neverDone' | 'ok';

const BUCKETS_BY_FILTER: Record<FilterKey, Bucket[]> = {
  needs: ['overdue', 'dueSoon', 'neverDone', 'idadeDesconhecida'],
  overdue: ['overdue'],
  dueSoon: ['dueSoon'],
  neverDone: ['neverDone', 'idadeDesconhecida'],
  ok: ['ok'],
};

interface Props {
  protocolId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Fired after a manejo is recorded, so the dashboard can refetch compliance. */
  onChanged?: () => void;
}

export function ProtocolDetailSheet({ protocolId, open, onOpenChange, onChanged }: Props) {
  const [detail, setDetail] = useState<ProtocolDetail | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [filter, setFilter] = useState<FilterKey>('needs');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [date, setDate] = useState<Date>(new Date());
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [isApplying, setIsApplying] = useState(false);

  const fetchDetail = useCallback(async () => {
    if (!protocolId) return;
    setIsLoading(true);
    try {
      const res = await fetch(`/api/bovinos/saude/protocolos/compliance?protocolId=${protocolId}`);
      if (!res.ok) throw new Error('Falha ao carregar');
      const json = await res.json();
      setDetail(json.protocol ?? null);
    } catch {
      toast.error('Não foi possível carregar os animais do protocolo.');
      setDetail(null);
    } finally {
      setIsLoading(false);
    }
  }, [protocolId]);

  useEffect(() => {
    if (open && protocolId) {
      fetchDetail();
      setSelected(new Set());
      setFilter('needs');
      setDate(new Date());
    }
  }, [open, protocolId, fetchDetail]);

  const counts = detail?.counts;
  const filterPills: Array<{ key: FilterKey; label: string; count: number }> = useMemo(() => {
    if (!counts) return [];
    return [
      { key: 'needs', label: 'Precisam', count: counts.overdue + counts.dueSoon + counts.neverDone + counts.idadeDesconhecida },
      { key: 'overdue', label: 'Atrasados', count: counts.overdue },
      { key: 'dueSoon', label: 'Em breve', count: counts.dueSoon },
      { key: 'neverDone', label: 'Nunca feito', count: counts.neverDone + counts.idadeDesconhecida },
      { key: 'ok', label: 'Em dia', count: counts.ok },
    ];
  }, [counts]);

  const visibleAnimals = useMemo(() => {
    if (!detail) return [];
    const allowed = new Set(BUCKETS_BY_FILTER[filter]);
    return detail.animals.filter((a) => allowed.has(a.bucket));
  }, [detail, filter]);

  const visibleTags = useMemo(() => visibleAnimals.map((a) => a.earTag), [visibleAnimals]);

  // Prune the selection to currently-visible animals whenever the filter
  // changes, so a bulk action can never apply to a no-longer-visible animal
  // from a different filter. Only rewrites state when something actually drops.
  useEffect(() => {
    setSelected((prev) => {
      if (prev.size === 0) return prev;
      const allowed = new Set(visibleTags);
      const next = new Set([...prev].filter((t) => allowed.has(t)));
      return next.size === prev.size ? prev : next;
    });
  }, [filter, visibleTags]);

  const allVisibleSelected = visibleTags.length > 0 && visibleTags.every((t) => selected.has(t));

  const toggle = (earTag: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(earTag)) next.delete(earTag);
      else next.add(earTag);
      return next;
    });
  };

  const toggleAllVisible = () => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (allVisibleSelected) visibleTags.forEach((t) => next.delete(t));
      else visibleTags.forEach((t) => next.add(t));
      return next;
    });
  };

  const handleApply = async () => {
    if (!detail || selected.size === 0) return;
    setIsApplying(true);
    try {
      const res = await fetch('/api/bovinos/saude/protocolos/aplicar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ protocolId: detail.id, earTags: [...selected], date }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        throw new Error(err?.error || 'Falha ao registrar');
      }
      const json = await res.json();
      toast.success(
        `${json.count} ${json.count === 1 ? 'manejo registrado' : 'manejos registrados'}!`,
      );
      setSelected(new Set());
      await fetchDetail();
      onChanged?.();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Erro ao registrar manejo');
    } finally {
      setIsApplying(false);
    }
  };

  const scheduleSummary = detail
    ? detail.scheduleType === 'intervalo'
      ? `a cada ${detail.intervalDays}d`
      : `meses ${(detail.scheduleMonths ?? []).map((m) => MONTHS[m - 1]).join(', ')}`
    : '';

  return (
    <Sheet open={open} onOpenChange={(o) => { if (!isApplying) onOpenChange(o); }}>
      <SheetContent side="right" className="w-full sm:max-w-md flex flex-col gap-0 p-0">
        <SheetHeader className="border-b">
          <SheetTitle className="flex items-center gap-2 text-base">
            <span className="flex h-7 w-7 items-center justify-center rounded-[8px] bg-primary-light text-primary">
              <Syringe className="h-3.5 w-3.5" />
            </span>
            {detail?.name ?? 'Protocolo'}
          </SheetTitle>
          <SheetDescription>
            {detail
              ? `${EVENT_TYPE_LABELS[detail.eventType] ?? detail.eventType} · ${AUDIENCE_LABELS[detail.audience] ?? detail.audience} · ${scheduleSummary}`
              : 'Carregando…'}
          </SheetDescription>
        </SheetHeader>

        {isLoading ? (
          <div className="flex flex-1 items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : !detail ? (
          <div className="flex flex-1 items-center justify-center p-4">
            <EmptyState icon={Syringe} title="Sem dados" description="Não foi possível carregar este protocolo." />
          </div>
        ) : (
          <>
            {/* Filter pills */}
            <div className="flex flex-wrap gap-1.5 border-b px-4 py-3">
              {filterPills.map((pill) => (
                <button
                  key={pill.key}
                  type="button"
                  onClick={() => setFilter(pill.key)}
                  className={cn(
                    'rounded-full border px-2.5 py-1 text-xs font-medium transition-colors tabular-nums',
                    filter === pill.key
                      ? 'bg-primary border-primary text-primary-foreground'
                      : 'bg-white border-border text-muted-foreground hover:bg-muted/50',
                  )}
                >
                  {pill.label} <span className="opacity-70">{pill.count}</span>
                </button>
              ))}
            </div>

            {/* Select-all row */}
            {visibleAnimals.length > 0 && (
              <div className="flex items-center justify-between px-4 py-2 text-xs text-muted-foreground border-b">
                <button
                  type="button"
                  onClick={toggleAllVisible}
                  className="font-medium text-primary hover:underline"
                >
                  {allVisibleSelected ? 'Limpar seleção' : `Selecionar todos (${visibleTags.length})`}
                </button>
                <span className="tabular-nums">{selected.size} selecionado{selected.size === 1 ? '' : 's'}</span>
              </div>
            )}

            {/* Animal list */}
            <div className="flex-1 overflow-y-auto">
              {visibleAnimals.length === 0 ? (
                <div className="flex h-full items-center justify-center p-6">
                  <EmptyState
                    icon={CheckCircle2}
                    title="Nada nesta categoria"
                    description="Nenhum animal corresponde a este filtro."
                  />
                </div>
              ) : (
                <ul className="divide-y">
                  {visibleAnimals.map((a) => {
                    const badge = bucketBadge(a);
                    const isSel = selected.has(a.earTag);
                    return (
                      <li key={a.earTag} className="flex items-center gap-3 px-4 py-2.5">
                        <button
                          type="button"
                          role="checkbox"
                          aria-checked={isSel}
                          aria-label={`Selecionar ${a.earTag}`}
                          onClick={() => toggle(a.earTag)}
                          className={cn(
                            'flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors',
                            isSel
                              ? 'bg-primary border-primary text-primary-foreground'
                              : 'bg-white border-input hover:border-primary',
                          )}
                        >
                          {isSel && <CheckCircle2 className="h-3.5 w-3.5" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => toggle(a.earTag)}
                          className="min-w-0 flex-1 text-left"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="font-mono text-sm font-medium truncate">{a.earTag}</span>
                            {a.name && <span className="text-xs text-muted-foreground truncate">{a.name}</span>}
                          </div>
                        </button>
                        <Badge variant="outline" className={cn('text-xs font-semibold shrink-0 tabular-nums', badge.className)}>
                          {badge.label}
                        </Badge>
                        <Link
                          href={`/dashboard/bovino/${encodeURIComponent(a.earTag)}`}
                          className="shrink-0 text-muted-foreground hover:text-foreground"
                          aria-label={`Abrir ${a.earTag}`}
                        >
                          <ChevronRight className="h-4 w-4" />
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {/* Bulk action footer */}
            <SheetFooter className="border-t gap-3">
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground shrink-0">Data do manejo</span>
                <Popover open={isCalendarOpen} onOpenChange={setIsCalendarOpen}>
                  <PopoverTrigger asChild>
                    <Button variant="outline" size="sm" className="justify-start text-left font-normal" disabled={isApplying}>
                      <CalendarIcon className="mr-2 h-3.5 w-3.5" />
                      {format(date, 'dd/MM/yyyy')}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={date}
                      onSelect={(d) => { if (d) { setDate(d); setIsCalendarOpen(false); } }}
                      autoFocus
                      disabled={(d) => d > new Date() || d < new Date('1900-01-01')}
                      locale={ptBR}
                    />
                  </PopoverContent>
                </Popover>
              </div>
              <Button onClick={handleApply} disabled={isApplying || selected.size === 0} className="w-full">
                {isApplying ? (
                  <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Registrando…</>
                ) : (
                  <><CheckCircle2 className="mr-2 h-4 w-4" /> Registrar manejo{selected.size > 0 ? ` (${selected.size})` : ''}</>
                )}
              </Button>
            </SheetFooter>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
