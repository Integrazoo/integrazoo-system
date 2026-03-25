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
  AreaChart as AreaChartIcon
} from "lucide-react";
import { toast } from "sonner";
import { SexBadge, StatusBadge } from "@/components/bovine/bovine_badges";
import { WeighingChart } from "@/components/weighing/weighing-chart";

interface ChartDataPoint {
  date: string;
  maleAvg?: number | null;
  femaleAvg?: number | null;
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
      date: Date;
      weightKG: number;
      earTag: string;
    }>;
    disposals: Array<{
      id: string;
      date: Date;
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
      createdAt: Date;
    }>;
  };
  chartData: ChartDataPoint[];
  reproduction?: {
    pregnancyRate: number | null;
    avgIEPDays: number | null;
    avgIPPDays: number | null;
  };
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

  if (isLoading) {
    return (
      <div className="p-6 space-y-6">
        <div className="space-y-2">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-4 w-96" />
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i}>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-4 w-4 rounded-full" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-8 w-16 mb-2" />
                <Skeleton className="h-3 w-32" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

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

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="space-y-1">
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground">
          Visão geral do rebanho e estatísticas em tempo real
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {/* Total Bovines */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total de Animais</CardTitle>
            <Beef className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.overview.totalBovines}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {stats.overview.activeBovines} ativos
            </p>
          </CardContent>
        </Card>

        {/* Average Weight (by sex) */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Peso Médio</CardTitle>
            <Weight className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-pink-500" />
                <div className="text-2xl font-bold">{stats.overview.averageWeightFemale ? `${stats.overview.averageWeightFemale} kg` : 'N/A'}</div>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-sky-600" />
                <div className="text-2xl font-bold">{stats.overview.averageWeightMale ? `${stats.overview.averageWeightMale} kg` : 'N/A'}</div>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Baseado em {stats.overview.totalWeighings} pesagens
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Growth Rate */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Taxa de Crescimento</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold">
                {isPositiveGrowth ? '+' : ''}{stats.overview.growthRate}%
              </span>
              {isPositiveGrowth ? (
                <TrendingUp className="h-4 w-4 text-green-500" />
              ) : (
                <TrendingDown className="h-4 w-4 text-red-500" />
              )}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Últimos 30 dias
            </p>
          </CardContent>
        </Card>

        {/* Total Disposals */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Saídas Registradas</CardTitle>
            <AlertCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.overview.totalDisposals}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Total histórico
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Reproductive KPIs */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Taxa de Prenhez</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.reproduction?.pregnancyRate !== null && stats.reproduction?.pregnancyRate !== undefined ? `${stats.reproduction.pregnancyRate}%` : 'N/A'}</div>
            <p className="text-xs text-muted-foreground mt-1">Positivas / Inseminações</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">IEP (média)</CardTitle>
            <AreaChartIcon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.reproduction?.avgIEPDays ? `${stats.reproduction.avgIEPDays} dias` : 'N/A'}</div>
            <p className="text-xs text-muted-foreground mt-1">Intervalo entre partos (média)</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">IPP (média)</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.reproduction?.avgIPPDays ? `${Math.round(stats.reproduction.avgIPPDays / 30)} meses` : 'N/A'}</div>
            <p className="text-xs text-muted-foreground mt-1">Idade ao primeiro parto (média)</p>
          </CardContent>
        </Card>
      </div>

      {/* Weight Chart */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AreaChartIcon className="h-5 w-5" />
            Evolução do Peso Médio do Rebanho
          </CardTitle>
        </CardHeader>
        <CardContent>
          {stats.chartData && stats.chartData.length > 0 ? (
            <WeighingChart data={stats.chartData} />
          ) : (
            <p className="text-sm text-muted-foreground text-center py-8">
              Nenhum dado disponível para exibir o gráfico
            </p>
          )}
        </CardContent>
      </Card>

      {/* Distribution Charts */}
      <div className="grid gap-4 md:grid-cols-2">
        {/* Status Distribution */}
        <Card>
          <CardHeader>
            <CardTitle>Distribuição por Status</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {stats.distribution.byStatus.map((item) => {
                const percentage = stats.overview.totalBovines > 0 
                  ? ((item.count / stats.overview.totalBovines) * 100).toFixed(1)
                  : '0';
                return (
                  <div key={item.status} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <StatusBadge status={item.status as any} />
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-medium">{item.count}</span>
                      <div className="w-32 h-2 bg-secondary rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-primary rounded-full transition-all"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                      <span className="text-xs text-muted-foreground w-12 text-right">
                        {percentage}%
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Sex Distribution */}
        <Card>
          <CardHeader>
            <CardTitle>Distribuição por Sexo</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {stats.distribution.bySex.map((item) => {
                const percentage = stats.overview.totalBovines > 0 
                  ? ((item.count / stats.overview.totalBovines) * 100).toFixed(1)
                  : '0';
                return (
                  <div key={item.sex} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <SexBadge sex={item.sex as any} />
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-medium">{item.count}</span>
                      <div className="w-32 h-2 bg-secondary rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-primary rounded-full transition-all"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                      <span className="text-xs text-muted-foreground w-12 text-right">
                        {percentage}%
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity */}
      <div className="grid gap-4 md:grid-cols-2">
        {/* Recent Weighings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Weight className="h-5 w-5" />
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
                  {stats.recent.weighings.slice(0, 5).map((weighing) => (
                    <TableRow key={weighing.id}>
                      <TableCell className="font-medium">{weighing.earTag}</TableCell>
                      <TableCell>{weighing.weightKG} kg</TableCell>
                      <TableCell className="text-right text-sm text-muted-foreground">
                        {new Date(weighing.date).toLocaleDateString('pt-BR')}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-4">
                Nenhuma pesagem registrada ainda
              </p>
            )}
          </CardContent>
        </Card>

        {/* Recent Bovines */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Plus className="h-5 w-5" />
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
                  {stats.recent.bovines.map((bovine) => (
                    <TableRow key={bovine.earTag}>
                      <TableCell className="font-medium">{bovine.earTag}</TableCell>
                      <TableCell>{bovine.name || '-'}</TableCell>
                      <TableCell className="text-right text-sm text-muted-foreground">
                        {new Date(bovine.createdAt).toLocaleDateString('pt-BR')}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-4">
                Nenhum animal cadastrado ainda
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Disposals */}
      {stats.recent.disposals.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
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
                {stats.recent.disposals.map((disposal) => (
                  <TableRow key={disposal.id}>
                    <TableCell className="font-medium">{disposal.earTag}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="capitalize">
                        {disposal.reason}
                      </Badge>
                    </TableCell>
                    <TableCell className="max-w-xs truncate">
                      {disposal.observation || '-'}
                    </TableCell>
                    <TableCell className="text-right text-sm text-muted-foreground">
                      {new Date(disposal.date).toLocaleDateString('pt-BR')}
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