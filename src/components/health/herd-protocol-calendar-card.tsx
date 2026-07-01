'use client';

import { useState } from 'react';
import { CalendarClock, ChevronRight, Settings2, Syringe } from 'lucide-react';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { cn } from '@/lib/utils';
import { ProtocolManagerModal } from '@/components/health/protocol-manager-modal';
import { ProtocolDetailSheet } from '@/components/health/protocol-detail-sheet';

const EVENT_TYPE_LABELS: Record<string, string> = {
  'vacinação': 'Vacinação',
  'vermifugação': 'Vermifugação',
  'tratamento': 'Tratamento',
  'exame': 'Exame',
  'consulta veterinária': 'Consulta',
  'outro': 'Outro',
};

const AUDIENCE_LABELS: Record<string, string> = {
  'todos': 'todos',
  'machos': 'machos',
  'fêmeas': 'fêmeas',
  'bezerros': 'bezerros',
  'novilhas': 'novilhas',
};

export interface ProtocolCompliance {
  id: string;
  name: string;
  eventType: string;
  audience: string;
  counts: {
    total: number;
    overdue: number;
    dueSoon: number;
    ok: number;
    neverDone: number;
    idadeDesconhecida: number;
  };
  nextDueInDays: number | null;
  sampleAnimals: Array<{
    earTag: string;
    name: string | null;
    daysUntilDue: number | null;
    bucket: string;
  }>;
}

// Worst bucket → badge colour. neverDone counts as needing attention (amber).
function worstBucketBadge(c: ProtocolCompliance['counts']) {
  if (c.overdue > 0) {
    const n = c.overdue;
    return { count: n, label: `${n} ${n === 1 ? 'atrasado' : 'atrasados'}`, className: 'bg-red-100 text-red-700 border-red-200' };
  }
  if (c.dueSoon > 0) {
    const n = c.dueSoon;
    return { count: n, label: `${n} ${n === 1 ? 'em breve' : 'em breve'}`, className: 'bg-amber-50 text-amber-700 border-amber-200' };
  }
  const pending = c.neverDone + c.idadeDesconhecida;
  if (pending > 0) {
    return { count: pending, label: `${pending} ${pending === 1 ? 'pendente' : 'pendentes'}`, className: 'bg-amber-50 text-amber-700 border-amber-200' };
  }
  return { count: 0, label: 'Em dia', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
}

// Headline aggregate: "47 animais precisam de aftosa em 12 dias".
function headline(p: ProtocolCompliance): string {
  const c = p.counts;
  const needing = c.overdue + c.dueSoon + c.neverDone;
  const label = EVENT_TYPE_LABELS[p.eventType] ?? p.eventType;
  if (c.total === 0) return `Nenhum animal no público-alvo (${AUDIENCE_LABELS[p.audience] ?? p.audience})`;
  if (needing === 0) {
    return `${c.total} ${c.total === 1 ? 'animal' : 'animais'} em dia`;
  }
  if (c.overdue > 0) {
    return `${needing} ${needing === 1 ? 'animal precisa' : 'animais precisam'} de ${label.toLowerCase()} — ${c.overdue} atrasado${c.overdue === 1 ? '' : 's'}`;
  }
  if (p.nextDueInDays != null && p.nextDueInDays >= 0) {
    return `${needing} ${needing === 1 ? 'animal precisa' : 'animais precisam'} de ${label.toLowerCase()} em ${p.nextDueInDays} dia${p.nextDueInDays === 1 ? '' : 's'}`;
  }
  return `${needing} ${needing === 1 ? 'animal precisa' : 'animais precisam'} de ${label.toLowerCase()}`;
}

interface Props {
  protocols: ProtocolCompliance[] | null;
  onChanged?: () => void;
}

export function HerdProtocolCalendarCard({ protocols, onChanged }: Props) {
  const [managerOpen, setManagerOpen] = useState(false);
  const [detailProtocolId, setDetailProtocolId] = useState<string | null>(null);
  const list = protocols ?? [];

  return (
    <>
      <Card className="gap-0">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold flex items-center justify-between flex-wrap gap-2">
            <span className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-[9px] bg-primary-light text-primary">
                <CalendarClock className="h-3.5 w-3.5" />
              </span>
              Calendário sanitário do rebanho
            </span>
            <Button
              variant="ghost"
              size="sm"
              className="h-7 gap-1.5 text-xs text-muted-foreground hover:text-foreground"
              onClick={() => setManagerOpen(true)}
            >
              <Settings2 className="h-3.5 w-3.5" />
              Gerenciar
            </Button>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {list.length > 0 ? (
            <ul className="divide-y">
              {list.map((p) => {
                const badge = worstBucketBadge(p.counts);
                return (
                  <li key={p.id} className="py-2.5">
                    <button
                      type="button"
                      onClick={() => setDetailProtocolId(p.id)}
                      className="flex w-full items-center justify-between gap-3 rounded-md -mx-2 px-2 py-1 text-left hover:bg-muted/50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-sm font-medium truncate">{p.name}</span>
                          <span className="text-xs text-muted-foreground shrink-0">
                            {AUDIENCE_LABELS[p.audience] ?? p.audience}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground truncate tabular-nums">{headline(p)}</p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <Badge
                          variant="outline"
                          className={cn('text-xs font-semibold min-w-[5.5rem] justify-center tabular-nums', badge.className)}
                        >
                          {badge.label}
                        </Badge>
                        <ChevronRight className="h-4 w-4 text-muted-foreground/50" />
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptyState
              icon={Syringe}
              title="Nenhum protocolo sanitário definido"
              description="Crie protocolos (aftosa, vermífugo, campanhas) para acompanhar quais animais precisam de manejo e quando."
              action={
                <Button variant="outline" size="sm" onClick={() => setManagerOpen(true)}>
                  <Settings2 className="h-3.5 w-3.5 mr-1.5" /> Definir protocolos
                </Button>
              }
            />
          )}
        </CardContent>
      </Card>

      <ProtocolManagerModal
        open={managerOpen}
        onOpenChange={setManagerOpen}
        onChanged={onChanged}
      />

      <ProtocolDetailSheet
        protocolId={detailProtocolId}
        open={detailProtocolId !== null}
        onOpenChange={(o) => { if (!o) setDetailProtocolId(null); }}
        onChanged={onChanged}
      />
    </>
  );
}
