import React from 'react';
import { Badge } from '@/components/ui/badge';

export type ResultType = 'positiva' | 'negativa' | 'normal' | 'cesarea' | 'inconclusiva' | 'na';

const resultColorMap: Record<ResultType, string> = {
  positiva: 'bg-primary-light text-primary border border-[#b3e6ce]',
  negativa: 'bg-red-100 text-red-800 border border-red-200',
  normal: 'bg-blue-100 text-blue-800 border border-blue-200',
  cesarea: 'bg-amber-100 text-amber-800 border border-amber-200',
  inconclusiva: 'bg-yellow-100 text-yellow-800 border border-yellow-200',
  na: 'bg-muted text-muted-foreground border border-border',
};

const resultLabelMap: Record<ResultType, string> = {
  positiva: 'Positiva',
  negativa: 'Negativa',
  normal: 'Normal',
  cesarea: 'Cesárea',
  inconclusiva: 'Inconclusiva',
  na: 'N/A',
};

export function ResultBadge({ result }: { result?: ResultType | string | null }) {
  if (!result) return <span className="text-sm text-muted-foreground">N/A</span>;
  const r = (result as ResultType) || 'na';
  const color = resultColorMap[r] || resultColorMap['na'];
  const label = resultLabelMap[r] || (typeof result === 'string' ? result : 'N/A');
  return <Badge variant="outline" className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${color}`}>{label}</Badge>;
}

export default ResultBadge;
