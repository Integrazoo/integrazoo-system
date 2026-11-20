'use client';

import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Legend,
} from 'recharts';

// ─── Status donut ─────────────────────────────────────────────────────────

const STATUS_COLORS: Record<string, string> = {
  ativo: '#008754',
  vendido: '#f1b42f',
  finalizado: '#94a3b8',
  morto: '#dc2626',
};

interface StatusSlice {
  status: string;
  count: number;
}

export function HerdStatusDonut({ data }: { data: StatusSlice[] }) {
  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-[240px] text-sm text-muted-foreground">
        Nenhum animal cadastrado.
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={240}>
      <PieChart>
        <Pie
          data={data}
          dataKey="count"
          nameKey="status"
          cx="50%"
          cy="50%"
          innerRadius={55}
          outerRadius={85}
          paddingAngle={2}
        >
          {data.map((entry) => (
            <Cell key={entry.status} fill={STATUS_COLORS[entry.status] ?? '#64748b'} />
          ))}
        </Pie>
        <Tooltip
          formatter={(value: number, name: string) => [`${value} animais`, name]}
          contentStyle={{
            backgroundColor: 'var(--card)',
            borderColor: 'hsl(var(--border))',
            borderRadius: 8,
            fontSize: 12,
            textTransform: 'capitalize',
          }}
        />
        <Legend
          formatter={(value: string) => (
            <span style={{ textTransform: 'capitalize', fontSize: 12 }}>{value}</span>
          )}
        />
      </PieChart>
    </ResponsiveContainer>
  );
}

// ─── Age / class distribution bars ──────────────────────────────────────────

interface ClassBucket {
  key: string;
  label: string;
  count: number;
}
// Age groups are ordered, so one green ramp: lighter = younger.

const CLASS_COLORS: Record<string, string> = {
  bezerro: '#7cc4a0',
  novilha: '#2f9e6c',
  vaca: '#006e43',
  sem_idade: '#94a3b8',
};

export function HerdAgeDistribution({ data }: { data: ClassBucket[] }) {
  if (!data || data.length === 0 || data.every((d) => d.count === 0)) {
    return (
      <div className="flex items-center justify-center h-[240px] text-sm text-muted-foreground">
        Cadastre datas de nascimento para ver a distribuição por idade.
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={data} margin={{ top: 5, right: 16, left: 0, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="label" tick={{ fontSize: 10 }} interval={0} />
        <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
        <Tooltip
          formatter={(value: number) => [`${value} animais`, 'Quantidade']}
          contentStyle={{
            backgroundColor: 'var(--card)',
            borderColor: 'hsl(var(--border))',
            borderRadius: 8,
            fontSize: 12,
          }}
        />
        <Bar dataKey="count" name="Animais" radius={[4, 4, 0, 0]} barSize={48}>
          {data.map((entry) => (
            <Cell key={entry.key} fill={CLASS_COLORS[entry.key] ?? '#64748b'} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
