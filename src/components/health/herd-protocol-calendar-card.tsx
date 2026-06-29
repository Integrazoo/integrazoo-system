'use client';

import { useState } from 'react';
import Link from 'next/link';
import { CalendarClock, Settings2, Syringe } from 'lucide-react';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { ProtocolManagerModal } from '@/components/health/protocol-manager-modal';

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
  const list = protocols ?? [];

  return (
    <>
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium flex items-center justify-between flex-wrap gap-2">
            <span className="flex items-center gap-2">
              <CalendarClock className="h-4 w-4 text-muted-foreground" />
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
                    <Link
                      href="/dashboard?pagina=rebanho"
                      className="flex items-center justify-between gap-3 rounded-md -mx-2 px-2 py-1 hover:bg-muted/50 transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-sm font-medium truncate">{p.name}</span>
                          <span className="text-xs text-muted-foreground shrink-0">
                            {AUDIENCE_LABELS[p.audience] ?? p.audience}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground truncate">{headline(p)}</p>
                      </div>
                      <Badge
                        variant="outline"
                        className={cn('text-xs font-semibold min-w-[5.5rem] justify-center shrink-0', badge.className)}
                      >
                        {badge.label}
                      </Badge>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="flex flex-col items-center justify-center py-6 text-center gap-2">
              <Syringe className="h-8 w-8 text-muted-foreground/25" />
              <p className="text-sm text-muted-foreground">
                Nenhum protocolo sanitário definido
              </p>
              <Button variant="outline" size="sm" className="mt-1" onClick={() => setManagerOpen(true)}>
                <Settings2 className="h-3.5 w-3.5 mr-1.5" /> Definir protocolos
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <ProtocolManagerModal
        open={managerOpen}
        onOpenChange={setManagerOpen}
        onChanged={onChanged}
      />
    </>
  );
}
