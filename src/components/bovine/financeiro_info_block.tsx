'use client';

import { useEffect, useState } from 'react';
import { DollarSign } from 'lucide-react';

import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';

/** R$ formatting; em-dash for null (NULL is never treated as 0). */
function brl(v: number | null | undefined): string {
  if (v === null || v === undefined) return '—';
  return v.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

/** neon-http numeric → number | null. */
function num(v: string | number | null | undefined): number | null {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

interface FinanceiroBlockProps {
  bovineEarTag: string;
  /** Already on the loaded bovine (numeric → string|number from API). */
  acquisitionCost: string | number | null | undefined;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
        {label}
      </div>
      <div className="text-sm font-medium tabular-nums">{children}</div>
    </div>
  );
}

export default function FinanceiroInfoBlock({ bovineEarTag, acquisitionCost }: FinanceiroBlockProps) {
  const [salePrice, setSalePrice] = useState<number | null>(null);
  const [buyer, setBuyer] = useState<string | null>(null);
  const [saleWeightKg, setSaleWeightKg] = useState<number | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await fetch(
          `/api/bovinos/saidas?earTag=${encodeURIComponent(bovineEarTag)}&limit=1`,
        );
        if (res.ok) {
          const json = await res.json();
          const d = json.data?.[0];
          if (active && d) {
            setSalePrice(num(d.salePrice));
            setBuyer(d.buyer ?? null);
            setSaleWeightKg(d.saleWeightKg ?? null);
          }
        }
      } catch {
        /* non-critical */
      } finally {
        if (active) setLoaded(true);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [bovineEarTag]);

  const acq = num(acquisitionCost);
  // Margin only when BOTH terms exist.
  const margin = acq != null && salePrice != null ? Number((salePrice - acq).toFixed(2)) : null;
  const perKg =
    salePrice != null && saleWeightKg ? Number((salePrice / saleWeightKg).toFixed(2)) : null;

  return (
    <Card className="overflow-hidden pt-0 gap-0">
      <div className="flex items-center gap-2.5 bg-muted/30 border-b px-5 py-3.5">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <DollarSign className="h-4 w-4" />
        </div>
        <span className="font-semibold text-sm">Financeiro</span>
      </div>
      <CardContent className="pt-6 px-5 sm:px-6">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-x-6 gap-y-5">
          <Field label="Custo de aquisição">{brl(acq)}</Field>
          <Field label="Preço de venda">{loaded ? brl(salePrice) : '…'}</Field>
          <Field label="Comprador">
            <span className="font-normal">{buyer || '—'}</span>
          </Field>
          <Field label="Margem">
            <span
              className={cn(
                'font-semibold',
                margin === null
                  ? 'text-muted-foreground'
                  : margin > 0
                    ? 'text-emerald-600'
                    : margin < 0
                      ? 'text-red-600'
                      : 'text-muted-foreground',
              )}
            >
              {brl(margin)}
            </span>
          </Field>
          {saleWeightKg ? <Field label="R$/kg (venda)">{brl(perKg)}</Field> : null}
        </div>
      </CardContent>
    </Card>
  );
}
