'use client'

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  TrendingUp,
  TrendingDown,
  Beef,
  Activity,
  Weight,
  AlertCircle,
  Plus,
  Calendar,
  CalendarClock,
  BarChart3,
  Baby,
  AreaChart as AreaChartIcon,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { SexBadge, StatusBadge } from "@/components/bovine/bovine_badges";
import { WeighingChart } from "@/components/weighing/weighing-chart";
import { BreedGMDChart } from "@/components/weighing/breed-gmd-chart";

// ─── Types ────────────────────────────────────────────────────────────────────

interface ChartDataPoint {
  date: string;
  maleAvg?: number | null;
  femaleAvg?: number | null;
}

interface PredictedCalving {
  bovineEarTag: string;
  bovineName: string | null;
  bovineBreed: string | null;
  eventDate: string;
  eventType: string;
  expectedBirthDate: string;
  daysUntilBirth: number;
}

interface BreedGMDData {
  breed: string;
  avgGMD: number;
}

interface DashboardStats {
  overview: {
    totalBovines: number;
    activeBovines: number;
    totalWeighings: number;
    totalDisposals: number;
    averageWeight: string;
    averageWeightMale?: string | null;
    averageWeightFemale?: string | null;
    growthRate: string;
  };
  distribution: {
    byStatus: Array<{ status: string; count: number }>;
    bySex: Array<{ sex: string; count: number }>;
  };
  recent: {
    weighings: Array<{
      id: string;
      date: string;
      weightKG: number;
      earTag: string;
    }>;
    disposals: Array<{
      id: string;
      date: string;
      reason: string;
      earTag: string;
      observation: string | null;
    }>;
    bovines: Array<{
      earTag: string;
      name: string | null;
      sex: string;
      breed: string | null;
      status: string;
      createdAt: string;
    }>;
  };
  chartData: ChartDataPoint[];
  reproduction?: {
    pregnancyRate: number | null;
    avgIEPDays: number | null;
    avgIPPDays: number | null;
  };
  predictedCalvings?: PredictedCalving[];
  breedGMD?: BreedGMDData[];
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function calvingUrgencyInfo(days: number) {
  if (days < 0)
    return { label: 'Atrasado', className: 'bg-red-100 text-red-700 border-red-200' };
  if (days <= 7)
    return { label: `${days}d`, className: 'bg-red-50 text-red-600 border-red-200' };
  if (days <= 14)
    return { label: `${days}d`, className: 'bg-amber-50 text-amber-600 border-amber-200' };
  return { label: `${days}d`, className: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
}

// ─── Loading Skeleton ─────────────────────────────────────────────────────────

function DashboardSkeleton() {
  return (
    <div className="p-6 space-y-6">
      <div className="flex items-start justify-between">
        <div className="space-y-2">
          <Skeleton className="h-7 w-48" />
          <Skeleton className="h-4 w-72" />
        </div>
        <Skeleton className="h-4 w-40" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[...Array(4)].map((_, i) => (
          <Card key={i}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-8 w-8 rounded-lg" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-8 w-20 mb-2" />
              <Skeleton className="h-3 w-36" />
            </CardContent>
          </Card>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-2">
          <CardHeader><Skeleton className="h-4 w-40" /></CardHeader>
          <CardContent className="grid grid-cols-3 gap-4">
            {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-16" />)}
          </CardContent>
        </Card>
        <Card className="lg:col-span-3">
          <CardHeader><Skeleton className="h-4 w-52" /></CardHeader>
          <CardContent className="space-y-3">
            {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-10" />)}
          </CardContent>
        </Card>
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader><Skeleton className="h-4 w-48" /></CardHeader>
          <CardContent><Skeleton className="h-64" /></CardContent>
        </Card>
        <Card>
          <CardHeader><Skeleton className="h-4 w-36" /></CardHeader>
          <CardContent><Skeleton className="h-64" /></CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/dashboard/stats');
      if (!response.ok) throw new Error('Failed to fetch statistics');
      const data = await response.json();
      setStats(data);
    } catch (error) {
      toast.error("Não foi possível carregar as estatísticas do dashboard.");
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) return <DashboardSkeleton />;

  if (!stats) {
    return (
      <div className="flex items-center justify-center h-full p-6">
        <Card className="max-w-md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-yellow-500" />
              Sem dados disponíveis
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Não foi possível carregar as estatísticas do dashboard.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const growthRate = parseFloat(stats.overview.growthRate);
  const isPositiveGrowth = growthRate >= 0;
  const upcomingCalvings = stats.predictedCalvings ?? [];
  const breedGMD = stats.breedGMD ?? [];

  return (
    <div className="p-6 space-y-6 max-w-screen-2xl">

      {/* ── Header ─────────────────────────────────────────────── */}
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
          <p className="text-sm text-muted-foreground">
            Visão geral do rebanho e estatísticas em tempo real
          </p>
        </div>
        <span className="text-sm text-muted-foreground self-center capitalize tabular-nums">
          {new Date().toLocaleDateString('pt-BR', {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
            year: 'numeric',
          })}
        </span>
      </div>

      {/* ── KPI Cards ──────────────────────────────────────────── */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total de Animais
            </CardTitle>
            <div className="h-8 w-8 rounded-lg bg-emerald-50 flex items-center justify-center shrink-0">
              <Beef className="h-4 w-4 text-emerald-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold tabular-nums">{stats.overview.totalBovines}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {stats.overview.activeBovines} ativos hoje
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Peso Médio</CardTitle>
            <div className="h-8 w-8 rounded-lg bg-sky-50 flex items-center justify-center shrink-0">
              <Weight className="h-4 w-4 text-sky-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <span className="inline-block w-2 h-2 rounded-full bg-pink-500 shrink-0" />
                <span className="text-xl font-bold tabular-nums">
                  {stats.overview.averageWeightFemale ? `${stats.overview.averageWeightFemale} kg` : 'N/A'}
                </span>
                <span className="text-xs text-muted-foreground">fêmea</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="inline-block w-2 h-2 rounded-full bg-sky-600 shrink-0" />
                <span className="text-xl font-bold tabular-nums">
                  {stats.overview.averageWeightMale ? `${stats.overview.averageWeightMale} kg` : 'N/A'}
                </span>
                <span className="text-xs text-muted-foreground">macho</span>
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              {stats.overview.totalWeighings} pesagens registradas
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Variação de Peso
            </CardTitle>
            <div className={cn(
              "h-8 w-8 rounded-lg flex items-center justify-center shrink-0",
              isPositiveGrowth ? "bg-emerald-50" : "bg-red-50"
            )}>
              {isPositiveGrowth
                ? <TrendingUp className="h-4 w-4 text-emerald-600" />
                : <TrendingDown className="h-4 w-4 text-red-500" />}
            </div>
          </CardHeader>
          <CardContent>
            <div className={cn(
              "text-3xl font-bold tabular-nums",
              isPositiveGrowth ? "text-emerald-600" : "text-red-500"
            )}>
              {isPositiveGrowth ? '+' : ''}{stats.overview.growthRate}%
            </div>
            <p className="text-xs text-muted-foreground mt-1">Peso médio — últimos 30 dias</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Saídas Registradas
            </CardTitle>
            <div className="h-8 w-8 rounded-lg bg-amber-50 flex items-center justify-center shrink-0">
              <AlertCircle className="h-4 w-4 text-amber-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold tabular-nums">{stats.overview.totalDisposals}</div>
            <p className="text-xs text-muted-foreground mt-1">Total histórico</p>
          </CardContent>
        </Card>
      </div>

      {/* ── Reproductive KPIs + Calving Prediction ─────────────── */}
      <div className="grid gap-4 lg:grid-cols-5">

        <Card className="lg:col-span-2">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Activity className="h-4 w-4 text-muted-foreground" />
              Indicadores Reprodutivos
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 divide-x">
              <div className="pr-4 space-y-1">
                <p className="text-xs text-muted-foreground uppercase tracking-wide">Prenhez</p>
                <p className="text-2xl font-bold tabular-nums">
                  {stats.reproduction?.pregnancyRate != null
                    ? `${stats.reproduction.pregnancyRate}%`
                    : 'N/A'}
                </p>
                <p className="text-xs text-muted-foreground">positivas / insem.</p>
              </div>
              <div className="px-4 space-y-1">
                <p className="text-xs text-muted-foreground uppercase tracking-wide">IEP</p>
                <p className="text-2xl font-bold tabular-nums">
                  {stats.reproduction?.avgIEPDays ? `${stats.reproduction.avgIEPDays}` : 'N/A'}
                </p>
                <p className="text-xs text-muted-foreground">dias (média)</p>
              </div>
              <div className="pl-4 space-y-1">
                <p className="text-xs text-muted-foreground uppercase tracking-wide">IPP</p>
                <p className="text-2xl font-bold tabular-nums">
                  {stats.reproduction?.avgIPPDays
                    ? `${Math.round(stats.reproduction.avgIPPDays / 30)}`
                    : 'N/A'}
                </p>
                <p className="text-xs text-muted-foreground">meses (média)</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-3">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center justify-between flex-wrap gap-2">
              <span className="flex items-center gap-2">
                <CalendarClock className="h-4 w-4 text-muted-foreground" />
                Partos Esperados — Próximos 30 dias
              </span>
              {upcomingCalvings.length > 0 && (
                <Badge
                  variant="outline"
                  className="bg-amber-50 text-amber-700 border-amber-200 font-medium"
                >
                  {upcomingCalvings.length} {upcomingCalvings.length === 1 ? 'vaca' : 'vacas'}
                </Badge>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {upcomingCalvings.length > 0 ? (
              <ul className="divide-y">
                {upcomingCalvings.map((c) => {
                  const { label, className } = calvingUrgencyInfo(c.daysUntilBirth);
                  return (
                    <li
                      key={`${c.bovineEarTag}-${c.eventDate}`}
                      className="flex items-center justify-between py-2.5 gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="min-w-0">
                          <span className="text-sm font-medium">{c.bovineEarTag}</span>
                          {c.bovineName && (
                            <span className="text-xs text-muted-foreground ml-1.5">{c.bovineName}</span>
                          )}
                        </div>
                        {c.bovineBreed && (
                          <Badge variant="outline" className="text-xs shrink-0 hidden sm:inline-flex">
                            {c.bovineBreed}
                          </Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className="text-xs text-muted-foreground hidden md:block">
                          {new Date(c.expectedBirthDate + 'T00:00:00').toLocaleDateString('pt-BR')}
                        </span>
                        <Badge
                          variant="outline"
                          className={cn("text-xs font-semibold min-w-[4.5rem] justify-center", className)}
                        >
                          {label}
                        </Badge>
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className="flex flex-col items-center justify-center py-6 text-center gap-2">
                <Baby className="h-8 w-8 text-muted-foreground/25" />
                <p className="text-sm text-muted-foreground">
                  Nenhum parto esperado nos próximos 30 dias
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* ── Charts ─────────────────────────────────────────────── */}
      <div className="grid gap-4 lg:grid-cols-3">

        <Card className="lg:col-span-2">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <AreaChartIcon className="h-4 w-4 text-muted-foreground" />
              Evolução do Peso Médio do Rebanho
            </CardTitle>
          </CardHeader>
          <CardContent>
            {stats.chartData && stats.chartData.length > 0 ? (
              <WeighingChart data={stats.chartData} />
            ) : (
              <div className="flex items-center justify-center h-[220px] text-sm text-muted-foreground">
                Nenhum dado disponível para o gráfico
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-muted-foreground" />
              GMD por Raça
            </CardTitle>
          </CardHeader>
          <CardContent>
            <BreedGMDChart data={breedGMD} />
          </CardContent>
        </Card>
      </div>

      {/* ── Distribution ───────────────────────────────────────── */}
      <div className="grid gap-4 md:grid-cols-2">

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Distribuição por Status</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {stats.distribution.byStatus.map((item) => {
                const pct = stats.overview.totalBovines > 0
                  ? ((item.count / stats.overview.totalBovines) * 100).toFixed(1)
                  : '0';
                return (
                  <div key={item.status} className="flex items-center justify-between gap-3">
                    <StatusBadge status={item.status as any} />
                    <div className="flex items-center gap-3 flex-1 justify-end">
                      <span className="text-sm font-medium tabular-nums w-6 text-right">{item.count}</span>
                      <div className="w-28 h-1.5 bg-muted rounded-full overflow-hidden">
                        <div
                          className="h-full bg-primary rounded-full transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="text-xs text-muted-foreground w-10 text-right tabular-nums">{pct}%</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Distribuição por Sexo</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {stats.distribution.bySex.map((item) => {
                const pct = stats.overview.totalBovines > 0
                  ? ((item.count / stats.overview.totalBovines) * 100).toFixed(1)
                  : '0';
                return (
                  <div key={item.sex} className="flex items-center justify-between gap-3">
                    <SexBadge sex={item.sex as any} />
                    <div className="flex items-center gap-3 flex-1 justify-end">
                      <span className="text-sm font-medium tabular-nums w-6 text-right">{item.count}</span>
                      <div className="w-28 h-1.5 bg-muted rounded-full overflow-hidden">
                        <div
                          className="h-full bg-primary rounded-full transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="text-xs text-muted-foreground w-10 text-right tabular-nums">{pct}%</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ── Recent Activity ─────────────────────────────────────── */}
      <div className="grid gap-4 md:grid-cols-2">

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Weight className="h-4 w-4 text-muted-foreground" />
              Pesagens Recentes
            </CardTitle>
          </CardHeader>
          <CardContent>
            {stats.recent.weighings.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Brinco</TableHead>
                    <TableHead>Peso</TableHead>
                    <TableHead className="text-right">Data</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {stats.recent.weighings.slice(0, 6).map((w) => (
                    <TableRow key={w.id}>
                      <TableCell className="font-medium">{w.earTag}</TableCell>
                      <TableCell className="tabular-nums">{w.weightKG} kg</TableCell>
                      <TableCell className="text-right text-sm text-muted-foreground tabular-nums">
                        {new Date(w.date).toLocaleDateString('pt-BR')}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-6">
                Nenhuma pesagem registrada ainda
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Plus className="h-4 w-4 text-muted-foreground" />
              Animais Adicionados Recentemente
            </CardTitle>
          </CardHeader>
          <CardContent>
            {stats.recent.bovines.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Brinco</TableHead>
                    <TableHead>Nome</TableHead>
                    <TableHead className="text-right">Adicionado</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {stats.recent.bovines.map((b) => (
                    <TableRow key={b.earTag}>
                      <TableCell className="font-medium">{b.earTag}</TableCell>
                      <TableCell className="text-muted-foreground">{b.name || '—'}</TableCell>
                      <TableCell className="text-right text-sm text-muted-foreground tabular-nums">
                        {new Date(b.createdAt).toLocaleDateString('pt-BR')}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-6">
                Nenhum animal cadastrado ainda
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {stats.recent.disposals.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Calendar className="h-4 w-4 text-muted-foreground" />
              Saídas Recentes
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Brinco</TableHead>
                  <TableHead>Motivo</TableHead>
                  <TableHead>Observação</TableHead>
                  <TableHead className="text-right">Data</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {stats.recent.disposals.map((d) => (
                  <TableRow key={d.id}>
                    <TableCell className="font-medium">{d.earTag}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="capitalize">{d.reason}</Badge>
                    </TableCell>
                    <TableCell className="max-w-xs truncate text-muted-foreground">
                      {d.observation || '—'}
                    </TableCell>
                    <TableCell className="text-right text-sm text-muted-foreground tabular-nums">
                      {new Date(d.date).toLocaleDateString('pt-BR')}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}