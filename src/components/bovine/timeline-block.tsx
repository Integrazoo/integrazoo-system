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
} from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { timelineResponseSchema, TimelineEvent, TimelineEventCategory } from '@/lib/models/timeline';

// ─── Category config ──────────────────────────────────────────────────────────

const categoryConfig: Record<
  TimelineEventCategory,
  {
    icon: React.ElementType;
    bg: string;
    iconColor: string;
    badgeClass: string;
    label: string;
  }
> = {
  birth: {
    icon: Leaf,
    bg: 'bg-[#d6f5e4]',
    iconColor: 'text-[#008754]',
    badgeClass: 'bg-[#d6f5e4] text-[#008754] border-[#b3e6ce]',
    label: 'Nascimento',
  },
  weighing: {
    icon: Weight,
    bg: 'bg-[#e0ecff]',
    iconColor: 'text-[#2563eb]',
    badgeClass: 'bg-[#e0ecff] text-[#2563eb] border-[#bdd5fe]',
    label: 'Pesagem',
  },
  reproductive: {
    icon: Heart,
    bg: 'bg-[#fce8f3]',
    iconColor: 'text-[#b5337a]',
    badgeClass: 'bg-[#fce8f3] text-[#b5337a] border-[#f5c0de]',
    label: 'Reprodução',
  },
  health: {
    icon: ShieldCheck,
    bg: 'bg-[#fef3d0]',
    iconColor: 'text-[#a07000]',
    badgeClass: 'bg-[#fef3d0] text-[#a07000] border-[#f5d87e]',
    label: 'Sanidade',
  },
  disposal: {
    icon: LogOut,
    bg: 'bg-[#f1f5f9]',
    iconColor: 'text-[#475569]',
    badgeClass: 'bg-[#f1f5f9] text-[#475569] border-[#cbd5e1]',
    label: 'Saída',
  },
};

// ─── Metadata chips ───────────────────────────────────────────────────────────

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
    <div className="mt-2.5 flex flex-wrap gap-1.5">
      {chips.map((c) => (
        <span
          key={c.label}
          className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-0.5 text-xs text-muted-foreground"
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
        <div className={cn('flex items-center justify-center w-8 h-8 rounded-lg shrink-0', cfg.bg, cfg.iconColor)}>
          <Icon className="h-4 w-4" />
        </div>
        {!isLast && (
          <div className="w-px flex-1 mt-1 bg-border/60 min-h-8" />
        )}
      </div>

      {/* Right – content card */}
      <div className="flex-1 pb-7">
        <div className="rounded-lg border bg-card p-3.5 transition-all duration-200 hover:border-primary/40 hover:shadow-sm">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="font-semibold text-sm leading-tight text-foreground">
              {event.title}
            </span>
            <span className={cn('inline-flex items-center rounded-full text-[10px] font-bold px-2 py-0.5 border', cfg.badgeClass)}>
              {cfg.label}
            </span>
          </div>
          {event.description && (
            <p className="mt-1 text-sm text-muted-foreground leading-relaxed">
              {event.description}
            </p>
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
    <div className="flex items-center gap-3 my-3">
      <div className="w-24 shrink-0" />
      <span className="inline-flex items-center rounded-full bg-primary/10 text-primary border border-primary/20 text-[10px] font-bold tracking-widest uppercase px-2.5 py-0.5">
        {year}
      </span>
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
      <div className="space-y-6 py-2">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="flex gap-4">
            <div className="w-24 shrink-0 flex flex-col items-end gap-1 pt-1">
              <Skeleton className="h-4 w-12 rounded" />
              <Skeleton className="h-3 w-8 rounded" />
            </div>
            <Skeleton className="h-8 w-8 rounded-lg shrink-0" />
            <Skeleton className="h-16 flex-1 rounded-lg" />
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
      <div className="flex flex-col items-center gap-3 py-12 text-center">
        <div className="rounded-full bg-muted/50 p-4">
          <Leaf className="h-8 w-8 text-muted-foreground/40" />
        </div>
        <div className="space-y-1">
          <p className="text-sm font-medium text-muted-foreground">
            Nenhum evento registrado
          </p>
          <p className="text-xs text-muted-foreground/70 max-w-xs">
            Eventos aparecerão aqui conforme você registrar pesagens, sanidade e reprodução.
          </p>
        </div>
      </div>
    );
  }

  // Group events by year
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
