'use client'

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
  CalendarClock,
} from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { cn, formatKg } from "@/lib/utils";
import { SexBadge, StatusBadge, ReasonBadge } from "@/components/bovine/bovine_badges";
import { WeighingChart } from "@/components/weighing/weighing-chart";
import { BreedGMDChart } from "@/components/weighing/breed-gmd-chart";
import {
  HerdProtocolCalendarCard,
  ProtocolCompliance,
} from "@/components/health/herd-protocol-calendar-card";
import { StatCard } from "@/components/dashboard/stat-card";
import { AlertListCard, type AlertItem } from "@/components/dashboard/alert-list-card";
import { DistributionCard } from "@/components/dashboard/distribution-card";
import { MetricTile } from "@/components/dashboard/metric-tile";
import { InfoHint } from "@/components/dashboard/info-hint";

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

const bovinoHref = (earTag: string) =>
  `/dashboard/bovino/${encodeURIComponent(earTag)}`;

const fmtDate = (iso: string) =>
  new Date(iso + 'T00:00:00').toLocaleDateString('pt-BR');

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

const healthMeta = (eventType: string, productName: string | null) =>
  `${HEALTH_EVENT_LABELS[eventType] ?? eventType}${productName ? ` · ${productName}` : ''}`;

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

      {/* Agenda block (2×2 cards) */}
      <Skeleton className="h-8 w-48 mb-4" />
      <div className="grid gap-4 lg:grid-cols-2 mb-10">
        {[...Array(4)].map((_, i) => (
          <Card key={i} className="gap-0">
            <CardContent className="space-y-3 pt-6">
              {[...Array(3)].map((_, j) => <Skeleton key={j} className="h-10" />)}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Charts */}
      <Skeleton className="h-8 w-56 mb-4" />
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="gap-0 lg:col-span-2">
          <CardContent className="pt-6"><Skeleton className="h-64" /></CardContent>
        </Card>
        <Card className="gap-0">
          <CardContent className="pt-6"><Skeleton className="h-64" /></CardContent>
        </Card>
      </div>
    </div>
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
          title="Não foi possível carregar o painel"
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

  // ── Map raw data → the shared alert-row shape ────────────────────────────
  const healthItems: AlertItem[] = upcomingHealth.map((h) => ({
    key: h.id,
    href: bovinoHref(h.bovineEarTag),
    primary: h.bovineEarTag,
    secondary: h.bovineName,
    meta: healthMeta(h.eventType, h.productName),
    date: fmtDate(h.nextDueDate),
    badge: dueUrgencyInfo(h.daysUntilDue),
  }));

  const withdrawalItems: AlertItem[] = activeWithdrawals.map((w) => ({
    key: w.id,
    href: bovinoHref(w.bovineEarTag),
    primary: w.bovineEarTag,
    secondary: w.bovineName,
    meta: healthMeta(w.eventType, w.productName),
    date: fmtDate(w.withdrawalEndDate),
    datePrefix: 'até ',
    badge: {
      label:
        w.daysRemaining === 0
          ? 'Termina hoje'
          : `${w.daysRemaining}d restante${w.daysRemaining === 1 ? '' : 's'}`,
      className: 'bg-red-50 text-red-600 border-red-200',
    },
  }));

  const calvingItems: AlertItem[] = upcomingCalvings.map((c) => ({
    key: `${c.bovineEarTag}-${c.eventDate}`,
    href: bovinoHref(c.bovineEarTag),
    primary: c.bovineEarTag,
    secondary: c.bovineName,
    meta: c.bovineBreed ?? null,
    date: fmtDate(c.expectedBirthDate),
    badge: calvingUrgencyInfo(c.daysUntilBirth),
  }));

  const healthHeaderBadge =
    overdueHealthCount > 0
      ? {
          label: `${overdueHealthCount} ${overdueHealthCount === 1 ? 'atrasado' : 'atrasados'}`,
          className: 'bg-red-100 text-red-700 border-red-200',
        }
      : upcomingHealth.length > 0
        ? {
            label: `${upcomingHealth.length} ${upcomingHealth.length === 1 ? 'agendado' : 'agendados'}`,
            className: 'bg-amber-50 text-amber-700 border-amber-200',
          }
        : null;

  return (
    <div className="p-6 md:p-10 max-w-screen-2xl">

      {/* ── Header ─────────────────────────────────────────────── */}
      <PageHeader
        className="mb-6"
        title="Visão geral"
        description="O que está acontecendo no rebanho e o que precisa da sua atenção."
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

        <StatCard
          icon={Beef}
          iconTint="bg-emerald-50 text-emerald-600"
          label="Total de Animais"
          href="/dashboard?pagina=rebanho"
          hint={`${stats.overview.activeBovines} ativos hoje`}
        >
          <div className="text-[28px] leading-none font-extrabold tabular-nums text-ink">
            {stats.overview.totalBovines}
          </div>
        </StatCard>

        <StatCard
          icon={Weight}
          iconTint="bg-sky-50 text-sky-600"
          label="Peso Médio"
          href="/dashboard?pagina=pesagens"
          hint={`${stats.overview.totalWeighings} pesagens registradas`}
        >
          <div className="space-y-1">
            <div className="flex items-baseline gap-1.5">
              <span className="w-2 h-2 rounded-full bg-pink-500 shrink-0 self-center" />
              <span className="text-lg font-extrabold tabular-nums text-ink leading-none">
                {stats.overview.averageWeightFemale ? formatKg(stats.overview.averageWeightFemale) : 'N/A'}
              </span>
              <span className="text-[11px] text-muted-foreground">fêmea</span>
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="w-2 h-2 rounded-full bg-sky-600 shrink-0 self-center" />
              <span className="text-lg font-extrabold tabular-nums text-ink leading-none">
                {stats.overview.averageWeightMale ? formatKg(stats.overview.averageWeightMale) : 'N/A'}
              </span>
              <span className="text-[11px] text-muted-foreground">macho</span>
            </div>
          </div>
        </StatCard>

        <StatCard
          icon={isPositiveGrowth ? TrendingUp : TrendingDown}
          iconTint={isPositiveGrowth ? "bg-emerald-50 text-emerald-600" : "bg-red-50 text-red-500"}
          label="Ganho de Peso (30 dias)"
          href="/dashboard?pagina=pesagens"
          hint="Variação do peso médio do rebanho"
        >
          <div className={cn(
            "text-[28px] leading-none font-extrabold tabular-nums",
            isPositiveGrowth ? "text-emerald-600" : "text-red-500"
          )}>
            {isPositiveGrowth ? '+' : ''}{stats.overview.growthRate}%
          </div>
        </StatCard>

        <StatCard
          icon={AlertCircle}
          iconTint="bg-amber-50 text-amber-600"
          label="Saídas Registradas"
          href="/dashboard?pagina=saidas"
          hint="Total no histórico"
        >
          <div className="text-[28px] leading-none font-extrabold tabular-nums text-ink">
            {stats.overview.totalDisposals}
          </div>
        </StatCard>
      </div>

      <div className="space-y-10">

        {/* ── Agenda do rebanho (action-first) ──────────────────── */}
        <section>
          <SectionHead
            icon={CalendarClock}
            title="Agenda do rebanho"
            sub="Manejos, partos e carências que precisam da sua atenção"
          />
          <div className="grid gap-4 lg:grid-cols-2">

            <AlertListCard
              icon={Syringe}
              title="Próximos manejos sanitários"
              headerBadge={healthHeaderBadge}
              items={healthItems}
              empty={{ icon: Syringe, text: 'Nenhum manejo sanitário previsto nos próximos 30 dias' }}
            />

            <AlertListCard
              icon={ShieldCheck}
              title="Carências ativas"
              info={{
                label: 'Carência',
                description:
                  'Período após uma medicação em que o leite ou a carne do animal não podem ser vendidos. Espere a carência terminar antes de comercializar.',
              }}
              headerBadge={
                activeWithdrawals.length > 0
                  ? {
                      label: `${activeWithdrawals.length} ${activeWithdrawals.length === 1 ? 'animal' : 'animais'}`,
                      className: 'bg-red-50 text-red-600 border-red-200',
                    }
                  : null
              }
              items={withdrawalItems}
              empty={{ icon: ShieldCheck, text: 'Nenhuma carência ativa — todos os produtos liberados' }}
            />

            <AlertListCard
              icon={Baby}
              title="Partos esperados (30 dias)"
              headerBadge={
                upcomingCalvings.length > 0
                  ? {
                      label: `${upcomingCalvings.length} ${upcomingCalvings.length === 1 ? 'vaca' : 'vacas'}`,
                      className: 'bg-amber-50 text-amber-700 border-amber-200',
                    }
                  : null
              }
              items={calvingItems}
              empty={{ icon: Baby, text: 'Nenhum parto esperado nos próximos 30 dias' }}
            />

            {/* Calendário sanitário do rebanho (protocolos) */}
            <HerdProtocolCalendarCard
              protocols={protocolCompliance}
              onChanged={fetchProtocolCompliance}
            />
          </div>
        </section>

        {/* ── Crescimento e desempenho ─────────────────────────── */}
        <section>
          <SectionHead icon={AreaChartIcon} title="Crescimento e desempenho" sub="Evolução do peso e ganho de peso por dia" />
          <div className="grid gap-4 lg:grid-cols-3">

            <Card className="gap-0 lg:col-span-2">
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

            <Card className="gap-0">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold text-ink flex items-center gap-1">
                  Ganho de peso por dia, por raça
                  <span className="text-muted-foreground/60 font-normal">(GMD)</span>
                  <InfoHint label="Ganho Médio Diário (GMD)">
                    Quantos quilos, em média, cada animal ganha por dia. Quanto maior, melhor o desempenho da raça.
                  </InfoHint>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <BreedGMDChart data={breedGMD} />
              </CardContent>
            </Card>
          </div>
        </section>

        {/* ── Reprodução ───────────────────────────────────────── */}
        <section>
          <SectionHead icon={Activity} title="Reprodução" sub="Eficiência reprodutiva do rebanho" />
          <Card className="gap-0">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold text-ink">Indicadores</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x">
                <MetricTile
                  className="pb-4 sm:pb-0 sm:pr-4"
                  label="Taxa de prenhez"
                  value={
                    stats.reproduction?.pregnancyRate != null
                      ? `${stats.reproduction.pregnancyRate}%`
                      : 'N/A'
                  }
                  unit="vacas prenhes / inseminações"
                  info="Percentual de inseminações que resultaram em prenhez confirmada. Quanto maior, melhor."
                />
                <MetricTile
                  className="py-4 sm:py-0 sm:px-4"
                  label="Intervalo entre partos"
                  acronym="IEP"
                  value={stats.reproduction?.avgIEPDays ? `${stats.reproduction.avgIEPDays}` : 'N/A'}
                  unit="dias (média)"
                  info="Tempo médio, em dias, entre um parto e o próximo da mesma vaca. Menor é melhor: significa vacas mais produtivas."
                />
                <MetricTile
                  className="pt-4 sm:pt-0 sm:pl-4"
                  label="Idade ao 1º parto"
                  acronym="IPP"
                  value={
                    stats.reproduction?.avgIPPDays
                      ? `${Math.round(stats.reproduction.avgIPPDays / 30)}`
                      : 'N/A'
                  }
                  unit="meses (média)"
                  info="Idade média, em meses, das vacas quando tiveram o primeiro bezerro. Menor costuma indicar melhor manejo."
                />
              </div>
            </CardContent>
          </Card>
        </section>

        {/* ── Composição do rebanho ────────────────────────────── */}
        <section>
          <SectionHead icon={PieChart} title="Composição do rebanho" sub="Distribuição por status e por sexo" />
          <div className="grid gap-4 md:grid-cols-2">
            <DistributionCard
              title="Por status"
              total={stats.overview.totalBovines}
              rows={stats.distribution.byStatus.map((item) => ({
                key: item.status,
                label: <StatusBadge status={item.status as never} />,
                count: item.count,
              }))}
            />
            <DistributionCard
              title="Por sexo"
              total={stats.overview.totalBovines}
              rows={stats.distribution.bySex.map((item) => ({
                key: item.sex,
                label: <SexBadge sex={item.sex as never} />,
                count: item.count,
              }))}
            />
          </div>
        </section>

        {/* ── Atividade recente ────────────────────────────────── */}
        <section>
          <SectionHead icon={History} title="Atividade recente" sub="Últimos lançamentos no rebanho" />
          <div className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">

              <Card className="gap-0">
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
                            <TableCell className="font-medium">
                              <Link href={bovinoHref(w.earTag)} className="text-primary hover:underline focus-visible:outline-none focus-visible:underline">
                                {w.earTag}
                              </Link>
                            </TableCell>
                            <TableCell className="tabular-nums">{w.weightKG} kg</TableCell>
                            <TableCell className="text-right text-sm text-muted-foreground tabular-nums">
                              {new Date(w.date).toLocaleDateString('pt-BR')}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  ) : (
                    <div className="flex flex-col items-start pt-1 pb-2 text-left gap-2">
                      <Weight className="h-8 w-8 text-muted-foreground/25" />
                      <p className="text-sm text-muted-foreground">
                        Nenhuma pesagem registrada ainda
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card className="gap-0">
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
                            <TableCell className="font-medium">
                              <Link href={bovinoHref(b.earTag)} className="text-primary hover:underline focus-visible:outline-none focus-visible:underline">
                                {b.earTag}
                              </Link>
                            </TableCell>
                            <TableCell className="text-muted-foreground">{b.name || '—'}</TableCell>
                            <TableCell className="text-right text-sm text-muted-foreground tabular-nums">
                              {new Date(b.createdAt).toLocaleDateString('pt-BR')}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  ) : (
                    <div className="flex flex-col items-start pt-1 pb-2 text-left gap-2">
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
              <Card className="gap-0">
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
                            <TableCell className="font-medium">
                              <Link href={bovinoHref(d.earTag)} className="text-primary hover:underline focus-visible:outline-none focus-visible:underline">
                                {d.earTag}
                              </Link>
                            </TableCell>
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
