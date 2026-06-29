'use client';

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { brl, monthLabel, type FinanceiroPeriodRow } from '@/lib/export-financeiro-pdf';

export function FinanceiroPeriodChart({ data }: { data: FinanceiroPeriodRow[] }) {
  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-[280px] text-sm text-muted-foreground">
        Nenhuma saída registrada com data para montar a série mensal.
      </div>
    );
  }

  const chartData = data.map((d) => ({
    month: monthLabel(d.month),
    entrada: d.totalIn,
    saida: d.totalOut,
    margem: d.margin,
  }));

  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={chartData} margin={{ top: 8, right: 16, left: 8, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="month" tick={{ fontSize: 11 }} interval={0} />
        <YAxis
          tick={{ fontSize: 11 }}
          tickFormatter={(v: number) =>
            v.toLocaleString('pt-BR', { notation: 'compact', maximumFractionDigits: 1 })
          }
        />
        <Tooltip
          formatter={(value: number, name: string) => [brl(value), name]}
          contentStyle={{
            backgroundColor: 'var(--card)',
            borderColor: 'hsl(var(--border))',
            borderRadius: 8,
            fontSize: 12,
          }}
        />
        <Legend formatter={(value: string) => <span style={{ fontSize: 12 }}>{value}</span>} />
        <Bar dataKey="entrada" name="Custo de aquisição" fill="#f1b42f" radius={[4, 4, 0, 0]} />
        <Bar dataKey="saida" name="Receita de venda" fill="#008754" radius={[4, 4, 0, 0]} />
        <Bar dataKey="margem" name="Margem" fill="#0891b2" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
