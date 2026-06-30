'use client';

import { Card } from '@/components/ui/card';
import { MapPin, Users, AlertTriangle } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { PaddockWithStats } from '@/lib/models/paddock';

// Stocking-rate threshold (UA/ha). Above this the paddock reads as overstocked.
const STOCKING_WARN = 1.5;
const STOCKING_HIGH = 2.5;

function uaColor(uaPerHa: number | null): string {
  if (uaPerHa == null) return 'text-muted-foreground';
  if (uaPerHa >= STOCKING_HIGH) return 'text-red-600';
  if (uaPerHa >= STOCKING_WARN) return 'text-amber-600';
  return 'text-primary';
}

interface PaddockCardProps {
  paddock: PaddockWithStats;
  onClick: () => void;
}

export function PaddockCard({ paddock, onClick }: PaddockCardProps) {
  const { name, areaHectares, headCount, uaPerHa, excludedHeadCount, forageType, active } = paddock;

  return (
    <Card
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick();
        }
      }}
      className={cn(
        'cursor-pointer gap-3 py-4 transition-colors hover:border-primary/40 hover:bg-primary-light/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1',
        !active && 'opacity-60',
      )}
    >
      <div className="px-4 flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-light">
            <MapPin className="h-4 w-4 text-primary" />
          </div>
          <div className="min-w-0">
            <p className="font-bold text-[15px] text-ink truncate">{name}</p>
            <p className="text-xs text-muted-foreground">
              {areaHectares != null ? `${areaHectares.toLocaleString('pt-BR')} ha` : 'Área não informada'}
              {forageType ? ` · ${forageType}` : ''}
            </p>
          </div>
        </div>
        {!active && (
          <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">
            Inativo
          </span>
        )}
      </div>

      <div className="px-4 grid grid-cols-2 gap-3">
        <div className="rounded-lg bg-muted/40 border border-border px-3 py-2.5">
          <div className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
            <Users className="h-3 w-3" /> Cabeças
          </div>
          <p className="mt-0.5 text-2xl font-extrabold tabular-nums text-ink">{headCount}</p>
        </div>
        <div className="rounded-lg bg-muted/40 border border-border px-3 py-2.5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">UA / ha</div>
          <p className={cn('mt-0.5 text-2xl font-extrabold tabular-nums', uaColor(uaPerHa))}>
            {uaPerHa != null ? uaPerHa.toLocaleString('pt-BR', { maximumFractionDigits: 2 }) : '—'}
          </p>
        </div>
      </div>

      {excludedHeadCount > 0 && (
        <div className="px-4">
          <p className="flex items-center gap-1 text-xs text-amber-600">
            <AlertTriangle className="h-3 w-3 shrink-0" />
            {excludedHeadCount} sem peso (não contabilizado na UA/ha)
          </p>
        </div>
      )}
    </Card>
  );
}
