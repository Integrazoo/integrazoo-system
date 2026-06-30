'use client'

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { SectionHead } from "@/components/ui/section-head";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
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
  Baby,
  History,
  PieChart,
  AreaChart as AreaChartIcon,
  ShieldCheck,
  Syringe,
} from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { SexBadge, StatusBadge, ReasonBadge } from "@/components/bovine/bovine_badges";
import { WeighingChart } from "@/components/weighing/weighing-chart";
import { BreedGMDChart } from "@/components/weighing/breed-gmd-chart";
import {
  HerdProtocolCalendarCard,
  ProtocolCompliance,
} from "@/components/health/herd-protocol-calendar-card";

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

interface HealthReminders {
  upcoming: Array<{
    id: string;
    bovineEarTag: string;
    bovineName: string | null;
    eventType: string;
    productName: string | null;
    nextDueDate: string;
    daysUntilDue: number;
  }>;
  withdrawals: Array<{
    id: string;
    bovineEarTag: string;
    bovineName: string | null;
    eventType: string;
    productName: string | null;
    withdrawalEndDate: string;
    daysRemaining: number;
  }>;
  counts: { upcoming: number; overdue: number; withdrawals: number };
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

function dueUrgencyInfo(days: number) {
  if (days < 0)
    return {
      label: days === -1 ? 'Atrasado 1d' : `Atrasado ${Math.abs(days)}d`,
      className: 'bg-red-100 text-red-700 border-red-200',
    };
  if (days === 0)
    return { label: 'Hoje', className: 'bg-red-50 text-red-600 border-red-200' };
  if (days <= 7)
    return { label: `${days}d`, className: 'bg-red-50 text-red-600 border-red-200' };
  if (days <= 14)
    return { label: `${days}d`, className: 'bg-amber-50 text-amber-600 border-amber-200' };
  return { label: `${days}d`, className: 'bg-slate-50 text-slate-600 border-slate-200' };
}

const HEALTH_EVENT_LABELS: Record<string, string> = {
  'vacinação': 'Vacinação',
  'vermifugação': 'Vermifugação',
  'tratamento': 'Tratamento',
  'exame': 'Exame',
  'consulta veterinária': 'Consulta',
  'outro': 'Outro',
};

// ─── Loading Skeleton ─────────────────────────────────────────────────────────

function DashboardSkeleton() {
  return (
    <div className="p-6 md:p-10 max-w-screen-2xl">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 mb-6">
        <div className="space-y-2">
          <Skeleton className="h-7 w-44" />
          <Skeleton className="h-4 w-72" />
        </div>
        <Skeleton className="h-4 w-44" />
      </div>

      {/* Overview strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-border rounded-xl overflow-hidden border mb-10">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="bg-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <Skeleton className="h-3.5 w-24" />
              <Skeleton className="h-7 w-7 rounded-lg" />
            </div>
            <Skeleton className="h-7 w-20" />
            <Skeleton className="h-3 w-28" />
          </div>
        ))}
      </div>

      <div className="space-y-10">
        {/* Reprodução */}
        <div>
          <Skeleton className="h-8 w-48 mb-4" />
          <div className="grid gap-4 lg:grid-cols-5">
            <Card className="lg:col-span-2">
              <CardContent className="grid grid-cols-3 gap-4 pt-0">
                {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-16" />)}
              </CardContent>
            </Card>
            <Card className="lg:col-span-3">
              <CardContent className="space-y-3 pt-0">
                {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-10" />)}
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Crescimento */}
        <div>
          <Skeleton className="h-8 w-56 mb-4" />
          <div className="grid gap-4 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardContent className="pt-0"><Skeleton className="h-64" /></CardContent>
            </Card>
            <Card>
              <CardContent className="pt-0"><Skeleton className="h-64" /></CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Stat strip cell ──────────────────────────────────────────────────────────

function StatChip({ icon: Icon, tint }: { icon: React.ElementType; tint: string }) {
  return (
    <span className={cn("h-7 w-7 rounded-lg flex items-center justify-center shrink-0", tint)}>
      <Icon className="h-3.5 w-3.5" />
    </span>
  );
}

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [reminders, setReminders] = useState<HealthReminders | null>(null);
  const [protocolCompliance, setProtocolCompliance] = useState<ProtocolCompliance[] | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchStats();
    fetchReminders();
    fetchProtocolCompliance();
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

  const fetchReminders = async () => {
    try {
      const response = await fetch('/api/bovinos/saude/reminders');
      if (!response.ok) throw new Error('Failed to fetch reminders');
      const data = await response.json();
      setReminders(data);
    } catch (error) {
      // Non-blocking: the dashboard still renders without reminders.
      console.error(error);
    }
  };

  const fetchProtocolCompliance = async () => {
    try {
      const response = await fetch('/api/bovinos/saude/protocolos/compliance');
      if (!response.ok) throw new Error('Failed to fetch protocol compliance');
      const data = await response.json();
      setProtocolCompliance(data.protocols ?? []);
    } catch (error) {
      // Non-blocking: the dashboard still renders without the sanitary calendar.
      console.error(error);
    }
  };

  if (isLoading) return <DashboardSkeleton />;

  if (!stats) {
    return (
      <div className="p-6 md:p-10 max-w-screen-2xl">
        <EmptyState
          icon={AlertCircle}
          title="Não foi possível carregar o dashboard"
          description="As estatísticas do rebanho não puderam ser carregadas agora. Verifique sua conexão e atualize a página."
        />
      </div>
    );
  }

  const growthRate = parseFloat(stats.overview.growthRate);
  const isPositiveGrowth = growthRate >= 0;
  const upcomingCalvings = stats.predictedCalvings ?? [];
  const breedGMD = stats.breedGMD ?? [];
  const upcomingHealth = reminders?.upcoming ?? [];
  const activeWithdrawals = reminders?.withdrawals ?? [];
  const overdueHealthCount = reminders?.counts.overdue ?? 0;

  return (
    <div className="p-6 md:p-10 max-w-screen-2xl">

      {/* ── Header ─────────────────────────────────────────────── */}
      <PageHeader
        className="mb-6"
        title="Dashboard"
        description="Visão geral do rebanho e estatísticas em tempo real"
        actions={
          <span className="text-sm text-muted-foreground capitalize tabular-nums">
            {new Date().toLocaleDateString('pt-BR', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            })}
          </span>
        }
      />

      {/* ── Overview strip ─────────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-border rounded-xl overflow-hidden border mb-10">

        {/* Total de Animais */}
        <div className="bg-card p-5 flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[13px] font-medium text-muted-foreground">Total de Animais</span>
            <StatChip icon={Beef} tint="bg-emerald-50 text-emerald-600" />
          </div>
          <div className="text-[28px] leading-none font-extrabold tabular-nums text-ink">
            {stats.overview.totalBovines}
          </div>
          <p className="text-xs text-muted-foreground mt-auto">
            {stats.overview.activeBovines} ativos hoje
          </p>
        </div>

        {/* Peso Médio */}
        <div className="bg-card p-5 flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[13px] font-medium text-muted-foreground">Peso Médio</span>
            <StatChip icon={Weight} tint="bg-sky-50 text-sky-600" />
          </div>
          <div className="space-y-1">
            <div className="flex items-baseline gap-1.5">
              <span className="w-2 h-2 rounded-full bg-pink-500 shrink-0 self-center" />
              <span className="text-lg font-extrabold tabular-nums text-ink leading-none">
                {stats.overview.averageWeightFemale ? `${stats.overview.averageWeightFemale} kg` : 'N/A'}
              </span>
              <span className="text-[11px] text-muted-foreground">fêmea</span>
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="w-2 h-2 rounded-full bg-sky-600 shrink-0 self-center" />
              <span className="text-lg font-extrabold tabular-nums text-ink leading-none">
                {stats.overview.averageWeightMale ? `${stats.overview.averageWeightMale} kg` : 'N/A'}
              </span>
              <span className="text-[11px] text-muted-foreground">macho</span>
            </div>
          </div>
          <p className="text-xs text-muted-foreground mt-auto">
            {stats.overview.totalWeighings} pesagens registradas
          </p>
        </div>

        {/* Variação de Peso */}
        <div className="bg-card p-5 flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[13px] font-medium text-muted-foreground">Variação de Peso</span>
            <StatChip
              icon={isPositiveGrowth ? TrendingUp : TrendingDown}
              tint={isPositiveGrowth ? "bg-emerald-50 text-emerald-600" : "bg-red-50 text-red-500"}
            />
          </div>
          <div className={cn(
            "text-[28px] leading-none font-extrabold tabular-nums",
            isPositiveGrowth ? "text-emerald-600" : "text-red-500"
          )}>
            {isPositiveGrowth ? '+' : ''}{stats.overview.growthRate}%
          </div>
          <p className="text-xs text-muted-foreground mt-auto">Peso médio — últimos 30 dias</p>
        </div>

        {/* Saídas Registradas */}
        <div className="bg-card p-5 flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[13px] font-medium text-muted-foreground">Saídas Registradas</span>
            <StatChip icon={AlertCircle} tint="bg-amber-50 text-amber-600" />
          </div>
          <div className="text-[28px] leading-none font-extrabold tabular-nums text-ink">
            {stats.overview.totalDisposals}
          </div>
          <p className="text-xs text-muted-foreground mt-auto">Total histórico</p>
        </div>
      </div>

      <div className="space-y-10">

        {/* ── Reprodução ───────────────────────────────────────── */}
        <section>
          <SectionHead icon={Activity} title="Reprodução" sub="Eficiência reprodutiva e partos previstos" />
          <div className="grid gap-4 lg:grid-cols-5">

            <Card className="lg:col-span-2">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold text-ink">Indicadores</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-3 divide-x">
                  <div className="pr-4 space-y-1">
                    <p className="text-xs text-muted-foreground uppercase tracking-wide">Prenhez</p>
                    <p className="text-2xl font-bold tabular-nums text-ink">
                      {stats.reproduction?.pregnancyRate != null
                        ? `${stats.reproduction.pregnancyRate}%`
                        : 'N/A'}
                    </p>
                    <p className="text-xs text-muted-foreground">positivas / insem.</p>
                  </div>
                  <div className="px-4 space-y-1">
                    <p className="text-xs text-muted-foreground uppercase tracking-wide">IEP</p>
                    <p className="text-2xl font-bold tabular-nums text-ink">
                      {stats.reproduction?.avgIEPDays ? `${stats.reproduction.avgIEPDays}` : 'N/A'}
                    </p>
                    <p className="text-xs text-muted-foreground">dias (média)</p>
                  </div>
                  <div className="pl-4 space-y-1">
                    <p className="text-xs text-muted-foreground uppercase tracking-wide">IPP</p>
                    <p className="text-2xl font-bold tabular-nums text-ink">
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
                <CardTitle className="text-sm font-semibold text-ink flex items-center justify-between flex-wrap gap-2">
                  <span>Partos esperados — próximos 30 dias</span>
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
        </section>

        {/* ── Sanidade: lembretes ───────────────────────────────── */}
        <section>
          <SectionHead icon={Syringe} title="Sanidade" sub="Calendário de protocolos, próximos manejos e carências ativas" />
          <div className="grid gap-4 lg:grid-cols-3">

            {/* Calendário sanitário do rebanho (protocolos) */}
            <HerdProtocolCalendarCard
              protocols={protocolCompliance}
              onChanged={fetchProtocolCompliance}
            />

            {/* Próximos manejos sanitários */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium flex items-center justify-between flex-wrap gap-2">
                  <span className="flex items-center gap-2">
                    <Syringe className="h-4 w-4 text-muted-foreground" />
                    Próximos manejos sanitários
                  </span>
                  {overdueHealthCount > 0 ? (
                    <Badge
                      variant="outline"
                      className="bg-red-100 text-red-700 border-red-200 font-medium"
                    >
                      {overdueHealthCount} {overdueHealthCount === 1 ? 'atrasado' : 'atrasados'}
                    </Badge>
                  ) : upcomingHealth.length > 0 ? (
                    <Badge
                      variant="outline"
                      className="bg-amber-50 text-amber-700 border-amber-200 font-medium"
                    >
                      {upcomingHealth.length} {upcomingHealth.length === 1 ? 'agendado' : 'agendados'}
                    </Badge>
                  ) : null}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {upcomingHealth.length > 0 ? (
                  <ul className="divide-y">
                    {upcomingHealth.map((h) => {
                      const { label, className } = dueUrgencyInfo(h.daysUntilDue);
                      return (
                        <li key={h.id} className="py-2.5">
                          <Link
                            href={`/dashboard/bovino/${encodeURIComponent(h.bovineEarTag)}`}
                            className="flex items-center justify-between gap-3 rounded-md -mx-2 px-2 py-1 hover:bg-muted/50 transition-colors"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="text-sm font-medium">{h.bovineEarTag}</span>
                                {h.bovineName && (
                                  <span className="text-xs text-muted-foreground truncate">{h.bovineName}</span>
                                )}
                              </div>
                              <p className="text-xs text-muted-foreground truncate">
                                {HEALTH_EVENT_LABELS[h.eventType] ?? h.eventType}
                                {h.productName ? ` · ${h.productName}` : ''}
                              </p>
                            </div>
                            <div className="flex items-center gap-3 shrink-0">
                              <span className="text-xs text-muted-foreground hidden md:block tabular-nums">
                                {new Date(h.nextDueDate + 'T00:00:00').toLocaleDateString('pt-BR')}
                              </span>
                              <Badge
                                variant="outline"
                                className={cn("text-xs font-semibold min-w-[5rem] justify-center", className)}
                              >
                                {label}
                              </Badge>
                            </div>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <div className="flex flex-col items-center justify-center py-6 text-center gap-2">
                    <Syringe className="h-8 w-8 text-muted-foreground/25" />
                    <p className="text-sm text-muted-foreground">
                      Nenhum manejo sanitário previsto nos próximos 30 dias
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
    
            {/* Carências ativas */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium flex items-center justify-between flex-wrap gap-2">
                  <span className="flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-muted-foreground" />
                    Carências ativas
                  </span>
                  {activeWithdrawals.length > 0 && (
                    <Badge
                      variant="outline"
                      className="bg-red-50 text-red-600 border-red-200 font-medium"
                    >
                      {activeWithdrawals.length} {activeWithdrawals.length === 1 ? 'animal' : 'animais'}
                    </Badge>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {activeWithdrawals.length > 0 ? (
                  <ul className="divide-y">
                    {activeWithdrawals.map((w) => (
                      <li key={w.id} className="py-2.5">
                        <Link
                          href={`/dashboard/bovino/${encodeURIComponent(w.bovineEarTag)}`}
                          className="flex items-center justify-between gap-3 rounded-md -mx-2 px-2 py-1 hover:bg-muted/50 transition-colors"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="text-sm font-medium">{w.bovineEarTag}</span>
                              {w.bovineName && (
                                <span className="text-xs text-muted-foreground truncate">{w.bovineName}</span>
                              )}
                            </div>
                            <p className="text-xs text-muted-foreground truncate">
                              {HEALTH_EVENT_LABELS[w.eventType] ?? w.eventType}
                              {w.productName ? ` · ${w.productName}` : ''}
                            </p>
                          </div>
                          <div className="flex items-center gap-3 shrink-0">
                            <span className="text-xs text-muted-foreground hidden md:block tabular-nums">
                              até {new Date(w.withdrawalEndDate + 'T00:00:00').toLocaleDateString('pt-BR')}
                            </span>
                            <Badge
                              variant="outline"
                              className="text-xs font-semibold min-w-[5rem] justify-center bg-red-50 text-red-600 border-red-200"
                            >
                              {w.daysRemaining === 0
                                ? 'Termina hoje'
                                : `${w.daysRemaining}d restante${w.daysRemaining === 1 ? '' : 's'}`}
                            </Badge>
                          </div>
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="flex flex-col items-center justify-center py-6 text-center gap-2">
                    <ShieldCheck className="h-8 w-8 text-muted-foreground/25" />
                    <p className="text-sm text-muted-foreground">
                      Nenhuma carência ativa — todos os produtos liberados
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </section>

        {/* ── Crescimento e desempenho ─────────────────────────── */}
        <section>
          <SectionHead icon={AreaChartIcon} title="Crescimento e desempenho" sub="Evolução do peso e ganho médio diário" />
          <div className="grid gap-4 lg:grid-cols-3">

            <Card className="lg:col-span-2">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold text-ink">
                  Evolução do peso médio do rebanho
                </CardTitle>
              </CardHeader>
              <CardContent>
                {stats.chartData && stats.chartData.length > 0 ? (
                  <WeighingChart data={stats.chartData} />
                ) : (
                  <div className="flex flex-col items-center justify-center h-[220px] text-center gap-2">
                    <AreaChartIcon className="h-8 w-8 text-muted-foreground/25" />
                    <p className="text-sm text-muted-foreground">
                      Registre pesagens para ver a evolução do peso
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold text-ink">GMD por raça</CardTitle>
              </CardHeader>
              <CardContent>
                <BreedGMDChart data={breedGMD} />
              </CardContent>
            </Card>
          </div>
        </section>

        {/* ── Composição do rebanho ────────────────────────────── */}
        <section>
          <SectionHead icon={PieChart} title="Composição do rebanho" sub="Distribuição por status e por sexo" />
          <div className="grid gap-4 md:grid-cols-2">

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold text-ink">Por status</CardTitle>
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
                <CardTitle className="text-sm font-semibold text-ink">Por sexo</CardTitle>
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
        </section>

        {/* ── Atividade recente ────────────────────────────────── */}
        <section>
          <SectionHead icon={History} title="Atividade recente" sub="Últimos lançamentos no rebanho" />
          <div className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">

              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-semibold text-ink">Pesagens recentes</CardTitle>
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
                    <div className="flex flex-col items-center justify-center py-6 text-center gap-2">
                      <Weight className="h-8 w-8 text-muted-foreground/25" />
                      <p className="text-sm text-muted-foreground">
                        Nenhuma pesagem registrada ainda
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-semibold text-ink">Animais cadastrados</CardTitle>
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
                    <div className="flex flex-col items-center justify-center py-6 text-center gap-2">
                      <Beef className="h-8 w-8 text-muted-foreground/25" />
                      <p className="text-sm text-muted-foreground">
                        Nenhum animal cadastrado ainda
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {stats.recent.disposals.length > 0 && (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-semibold text-ink">Saídas recentes</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="overflow-x-auto">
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
                              <ReasonBadge reason={d.reason} />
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
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
