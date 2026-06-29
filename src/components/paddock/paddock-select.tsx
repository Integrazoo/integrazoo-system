'use client';

import { useEffect, useState } from 'react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

// Sentinel for "Sem piquete" — Radix Select forbids an empty-string item value.
export const NO_PADDOCK = '__none__';

export type PaddockOption = { id: string; name: string };

export function usePaddockOptions() {
  const [paddocks, setPaddocks] = useState<PaddockOption[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/bovinos/piquetes');
        if (!res.ok) throw new Error('Falha ao carregar piquetes');
        const json = await res.json();
        if (!cancelled) {
          setPaddocks(
            (json.data ?? [])
              .filter((p: { active: boolean }) => p.active)
              .map((p: { id: string; name: string }) => ({ id: p.id, name: p.name })),
          );
        }
      } catch {
        if (!cancelled) setPaddocks([]);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return { paddocks, isLoading };
}

interface PaddockSelectProps {
  // Selected paddock id, or null = "Sem piquete".
  value: string | null;
  onChange: (paddockId: string | null) => void;
  disabled?: boolean;
  className?: string;
  placeholder?: string;
  // When true, includes the explicit "Sem piquete" (exit) choice.
  includeNone?: boolean;
}

// A paddock <Select> usable by the cadastro form, bulk-weighing modal, and the
// "Mover animais" dialog. "Sem piquete" maps to a null value.
export function PaddockSelect({
  value,
  onChange,
  disabled,
  className,
  placeholder = 'Selecione um piquete',
  includeNone = true,
}: PaddockSelectProps) {
  const { paddocks, isLoading } = usePaddockOptions();

  return (
    <Select
      value={value ?? NO_PADDOCK}
      onValueChange={(v) => onChange(v === NO_PADDOCK ? null : v)}
      disabled={disabled || isLoading}
    >
      <SelectTrigger className={className}>
        <SelectValue placeholder={isLoading ? 'Carregando…' : placeholder} />
      </SelectTrigger>
      <SelectContent>
        {includeNone && <SelectItem value={NO_PADDOCK}>Sem piquete</SelectItem>}
        {paddocks.map((p) => (
          <SelectItem key={p.id} value={p.id}>
            {p.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
