'use client'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

interface ChartDataPoint {
  date: string;
  maleAvg?: number | null;
  femaleAvg?: number | null;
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
            backgroundColor: 'var(--card)',
            borderColor: 'hsl(var(--border))',
          }}
        />
        <Legend />
        {/* Female (fêmea) */}
        <Line
          type="monotone"
          dataKey="femaleAvg"
          name="Fêmea (kg)"
          stroke="#ec4899"
          dot={false}
          activeDot={{ r: 6 }}
        />
        {/* Male (macho) */}
        <Line
          type="monotone"
          dataKey="maleAvg"
          name="Macho (kg)"
          stroke="#2563eb"
          dot={false}
          activeDot={{ r: 6 }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}