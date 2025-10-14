'use client'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

interface ChartDataPoint {
  date: string;
  averageWeight: number;
}

interface WeighingChartProps {
  data: ChartDataPoint[];
}

export function WeighingChart({ data }: WeighingChartProps) {
  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-full text-muted-foreground">
        <p>Não há dados suficientes para exibir o gráfico.</p>
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={300}>
      <LineChart
        data={data}
        margin={{
          top: 5,
          right: 30,
          left: 20,
          bottom: 5,
        }}
      >
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="date" />
        <YAxis />
        <Tooltip
          contentStyle={{
            backgroundColor: 'hsl(var(--card))',
            borderColor: 'hsl(var(--border))',
          }}
        />
        <Legend />
        <Line type="monotone" dataKey="averageWeight" name="Peso Médio (KG)" stroke="#20764a" activeDot={{ r: 8 }} />
      </LineChart>
    </ResponsiveContainer>
  );
}