import React from 'react';
import { Badge } from '@/components/ui/badge';

export type ResultType = 'positiva' | 'negativa' | 'normal' | 'cesarea' | 'inconclusiva' | 'na';

const resultColorMap: Record<ResultType, string> = {
  positiva: 'bg-green-100 text-green-800',
  negativa: 'bg-red-100 text-red-800',
  normal: 'bg-blue-100 text-blue-800',
  cesarea: 'bg-amber-100 text-amber-800',
  inconclusiva: 'bg-yellow-100 text-yellow-800',
  na: 'bg-gray-100 text-gray-700',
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
  return <Badge className={`text-sm ${color}`}>{label}</Badge>;
}

export default ResultBadge;
