'use client'

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';

export interface BreedGMDDataPoint {
  breed: string;
  avgGMD: number;
}

interface BreedGMDChartProps {
  data: BreedGMDDataPoint[];
}

// Lead with the brand palette (primary green, secondary amber) pulled from the
// theme tokens; the remaining hues give distinct bars for additional breeds.
const COLORS = ['var(--primary)', '#16a34a', '#0891b2', '#2563eb', '#7c3aed', 'var(--secondary)', '#0d9488', '#a16207'];

export function BreedGMDChart({ data }: BreedGMDChartProps) {
  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-[220px] text-sm text-muted-foreground">
        Dados insuficientes para análise por raça.
      </div>
    );
  }

  const chartHeight = Math.max(220, data.length * 52);

  return (
    <ResponsiveContainer width="100%" height={chartHeight}>
      <BarChart
        data={data}
        layout="vertical"
        margin={{ top: 5, right: 48, left: 8, bottom: 5 }}
      >
        <CartesianGrid strokeDasharray="3 3" horizontal={false} />
        <XAxis
          type="number"
          tickFormatter={(v: number) => v.toFixed(2)}
          tick={{ fontSize: 11 }}
          unit=" kg/d"
        />
        <YAxis
          type="category"
          dataKey="breed"
          tick={{ fontSize: 12 }}
          width={80}
        />
        <Tooltip
          formatter={(value: number) => [`${value.toFixed(3)} kg/dia`, 'GMD Médio']}
          contentStyle={{
            backgroundColor: 'var(--card)',
            borderColor: 'hsl(var(--border))',
            borderRadius: 8,
            fontSize: 12,
          }}
        />
        <Bar dataKey="avgGMD" name="GMD Médio" radius={[0, 4, 4, 0]} barSize={22}>
          {data.map((entry, index) => (
            <Cell
              key={`cell-${index}`}
              fill={entry.avgGMD >= 0 ? COLORS[index % COLORS.length] : 'var(--destructive)'}
            />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
