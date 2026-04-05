'use client';

import { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import {
  Leaf,
  Weight,
  Heart,
  ShieldCheck,
  LogOut,
  ChevronRight,
} from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { timelineResponseSchema, TimelineEvent, TimelineEventCategory } from '@/lib/models/timeline';

// ─── Category config ──────────────────────────────────────────────────────────

const categoryConfig: Record<
  TimelineEventCategory,
  {
    icon: React.ElementType;
    dotColor: string;
    badgeClass: string;
    lineColor: string;
  }
> = {
  birth: {
    icon: Leaf,
    dotColor: 'bg-emerald-500',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    lineColor: 'border-emerald-300',
  },
  weighing: {
    icon: Weight,
    dotColor: 'bg-blue-500',
    badgeClass: 'bg-blue-100 text-blue-800 border-blue-200',
    lineColor: 'border-blue-300',
  },
  reproductive: {
    icon: Heart,
    dotColor: 'bg-rose-500',
    badgeClass: 'bg-rose-100 text-rose-800 border-rose-200',
    lineColor: 'border-rose-300',
  },
  health: {
    icon: ShieldCheck,
    dotColor: 'bg-amber-500',
    badgeClass: 'bg-amber-100 text-amber-800 border-amber-200',
    lineColor: 'border-amber-300',
  },
  disposal: {
    icon: LogOut,
    dotColor: 'bg-slate-500',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
    lineColor: 'border-slate-300',
  },
};

// ─── Metadata rendering ───────────────────────────────────────────────────────

function MetadataChips({ category, metadata }: { category: TimelineEventCategory; metadata: Record<string, unknown> }) {
  const chips: { label: string; value: string }[] = [];

  if (category === 'reproductive') {
    if (metadata.bullEarTag) chips.push({ label: 'Touro', value: String(metadata.bullEarTag) });
    if (metadata.observation) chips.push({ label: 'Obs', value: String(metadata.observation) });
  }

  if (category === 'health') {
    if (metadata.dose) chips.push({ label: 'Dose', value: String(metadata.dose) });
    if (metadata.batchNumber) chips.push({ label: 'Lote', value: String(metadata.batchNumber) });
    if (metadata.withdrawalDays != null) chips.push({ label: 'Carência', value: `${metadata.withdrawalDays}d` });
    if (metadata.nextDueDate) {
      const d = new Date(metadata.nextDueDate as string);
      chips.push({ label: 'Próxima', value: format(d, 'dd/MM/yyyy', { locale: ptBR }) });
    }
    if (metadata.observation) chips.push({ label: 'Obs', value: String(metadata.observation) });
  }

  if (category === 'disposal' && metadata.observation) {
    chips.push({ label: 'Obs', value: String(metadata.observation) });
  }

  if (chips.length === 0) return null;

  return (
    <div className="mt-2 flex flex-wrap gap-1.5">
      {chips.map((c) => (
        <span
          key={c.label}
          className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs text-muted-foreground"
        >
          <span className="font-medium text-foreground/80">{c.label}:</span>
          {c.value}
        </span>
      ))}
    </div>
  );
}

// ─── Single event row ─────────────────────────────────────────────────────────

function TimelineRow({ event, isLast }: { event: TimelineEvent; isLast: boolean }) {
  const cfg = categoryConfig[event.category];
  const Icon = cfg.icon;

  return (
    <div className="flex gap-4">
      {/* Left – date column */}
      <div className="w-24 shrink-0 pt-1 text-right">
        <p className="text-xs font-semibold text-foreground leading-tight">
          {format(new Date(event.date), 'dd MMM', { locale: ptBR })}
        </p>
        <p className="text-[11px] text-muted-foreground">
          {format(new Date(event.date), 'yyyy')}
        </p>
      </div>

      {/* Center – connector */}
      <div className="flex flex-col items-center">
        <div className={`flex items-center justify-center w-8 h-8 rounded-full shadow-sm ring-2 ring-background ${cfg.dotColor}`}>
          <Icon className="h-4 w-4 text-white" />
        </div>
        {!isLast && <div className="w-0.5 flex-1 mt-1 bg-border min-h-6" />}
      </div>

      {/* Right – content card */}
      <div className="flex-1 pb-8">
        <div className="rounded-xl border bg-card shadow-sm p-3.5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="font-semibold text-sm leading-tight">{event.title}</span>
            <Badge variant="outline" className={`text-[11px] ${cfg.badgeClass}`}>
              {event.category === 'birth' ? 'Nascimento'
                : event.category === 'weighing' ? 'Pesagem'
                : event.category === 'reproductive' ? 'Reprodução'
                : event.category === 'health' ? 'Sanidade'
                : 'Saída'}
            </Badge>
          </div>
          {event.description && (
            <p className="mt-1 text-sm text-muted-foreground">{event.description}</p>
          )}
          <MetadataChips category={event.category} metadata={event.metadata} />
        </div>
      </div>
    </div>
  );
}

// ─── Year group divider ───────────────────────────────────────────────────────

function YearDivider({ year }: { year: number }) {
  return (
    <div className="flex items-center gap-3 my-2">
      <div className="w-24 shrink-0" />
      <div className="flex items-center gap-2">
        <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
        <span className="text-xs font-bold text-muted-foreground tracking-widest uppercase">
          {year}
        </span>
      </div>
    </div>
  );
}

// ─── Main block ───────────────────────────────────────────────────────────────

export default function TimelineBlock({ bovineEarTag }: { bovineEarTag: string }) {
  const [events, setEvents] = useState<TimelineEvent[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!bovineEarTag) return;
    setLoading(true);
    setError(null);
    fetch(`/api/bovinos/timeline?earTag=${encodeURIComponent(bovineEarTag)}`)
      .then(async (res) => {
        if (!res.ok) throw new Error('Falha ao buscar linha do tempo.');
        const parsed = timelineResponseSchema.parse(await res.json());
        setEvents(parsed.data);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Erro desconhecido.'))
      .finally(() => setLoading(false));
  }, [bovineEarTag]);

  if (loading) {
    return (
      <div className="space-y-4 py-2">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="flex gap-4">
            <Skeleton className="h-10 w-24 rounded-lg" />
            <Skeleton className="h-10 w-10 rounded-full shrink-0" />
            <Skeleton className="h-16 flex-1 rounded-xl" />
          </div>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
        {error}
      </div>
    );
  }

  if (!events || events.length === 0) {
    return (
      <div className="py-12 text-center text-sm text-muted-foreground">
        Nenhum evento registrado para este animal.
      </div>
    );
  }

  // Group events by year for divider rendering
  const rows: Array<{ type: 'year'; year: number } | { type: 'event'; event: TimelineEvent; index: number }> = [];
  let lastYear: number | null = null;
  events.forEach((event, index) => {
    const year = new Date(event.date).getFullYear();
    if (year !== lastYear) {
      rows.push({ type: 'year', year });
      lastYear = year;
    }
    rows.push({ type: 'event', event, index });
  });

  return (
    <div className="pt-2">
      {rows.map((row, i) => {
        if (row.type === 'year') {
          return <YearDivider key={`year-${row.year}`} year={row.year} />;
        }
        return (
          <TimelineRow
            key={row.event.id + '-' + row.index}
            event={row.event}
            isLast={i === rows.length - 1}
          />
        );
      })}
    </div>
  );
}
