'use client';

import { formatKg } from "@/lib/utils";
import { useEffect, useMemo, useState } from 'react';
import {
  FileText,
  PieChart as PieChartIcon,
  Activity,
  TrendingUp,
  Table as TableIcon,
  FileDown,
  Loader2,
  AlertCircle,
  Baby,
} from 'lucide-react';
import { toast } from 'sonner';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { SectionHead } from '@/components/ui/section-head';
import { PageHeader } from '@/components/ui/page-header';
import { EmptyState } from '@/components/ui/empty-state';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { SexBadge, StatusBadge } from '@/components/bovine/bovine_badges';
import { BreedGMDChart } from '@/components/weighing/breed-gmd-chart';
import {
  HerdStatusDonut,
  HerdAgeDistribution,
} from '@/components/reports/herd-composition-charts';
import {
  exportHerdPDF,
  exportHerdRosterPDF,
  type HerdReport,
  type HerdRosterRow,
} from '@/lib/export-herd-pdf';

// ─── Types ────────────────────────────────────────────────────────────────────

interface DashboardStats {
  reproduction?: {
    pregnancyRate: number | null;
    avgIEPDays: number | null;
    avgIPPDays: number | null;
  };
  predictedCalvings?: Array<{
    bovineEarTag: string;
    bovineName: string | null;
    bovineBreed: string | null;
    expectedBirthDate: string;
    daysUntilBirth: number;
  }>;
  breedGMD?: Array<{ breed: string; avgGMD: number }>;
}

const STATUS_OPTIONS = [
  { value: 'todos', label: 'Todos os status' },
  { value: 'ativo', label: 'Apenas ativos' },
  { value: 'vendido', label: 'Vendidos' },
  { value: 'finalizado', label: 'Finalizados' },
  { value: 'morto', label: 'Mortos' },
];

const classLabel: Record<string, string> = {
  bezerro: 'Bezerro(a)',
  novilha: 'Novilha/Garrote',
  vaca: 'Vaca/Touro',
  sem_idade: '—',
};

function ageLabel(months: number | null): string {
  if (months == null) return '—';
  const years = Math.floor(months / 12);
  const rem = months % 12;
  if (years === 0) return `${months}m`;
  if (rem === 0) return `${years}a`;
  return `${years}a ${rem}m`;
}

// ─── Loading skeleton (consistent with main dashboard) ─────────────────────────

function ReportsSkeleton() {
  return (
    <div className="p-6 md:p-10 max-w-screen-2xl">
      <div className="flex items-start justify-between gap-4 mb-6">
        <div className="space-y-2">
          <Skeleton className="h-7 w-48" />
          <Skeleton className="h-4 w-80" />
        </div>
        <Skeleton className="h-9 w-36" />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-border rounded-xl overflow-hidden border mb-10">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="bg-card p-5 space-y-3">
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="h-7 w-20" />
            <Skeleton className="h-3 w-28" />
          </div>
        ))}
      </div>

      <div className="space-y-10">
        <div>
          <Skeleton className="h-8 w-48 mb-4" />
          <div className="grid gap-4 md:grid-cols-2">
            <Card><CardContent className="pt-6"><Skeleton className="h-60" /></CardContent></Card>
            <Card><CardContent className="pt-6"><Skeleton className="h-60" /></CardContent></Card>
          </div>
        </div>
        <div>
          <Skeleton className="h-8 w-56 mb-4" />
          <Card><CardContent className="pt-6"><Skeleton className="h-64" /></CardContent></Card>
        </div>
      </div>
    </div>
  );
}

// ─── Page ───────────────────────────────────────────────────────────────────

export default function RelatoriosPage() {
  const [report, setReport] = useState<HerdReport | null>(null);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [exporting, setExporting] = useState<'herd' | 'roster' | null>(null);
  const [statusFilter, setStatusFilter] = useState('todos');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [reportRes, statsRes] = await Promise.all([
        fetch('/api/bovinos/relatorios'),
        fetch('/api/dashboard/stats'),
      ]);
      if (!reportRes.ok) throw new Error('Falha ao buscar relatório do rebanho');
      setReport(await reportRes.json());
      if (statsRes.ok) setStats(await statsRes.json());
    } catch (error) {
      console.error(error);
      toast.error('Não foi possível carregar os relatórios.');
    } finally {
      setIsLoading(false);
    }
  };

  const filteredRoster = useMemo<HerdRosterRow[]>(() => {
    if (!report) return [];
    if (statusFilter === 'todos') return report.roster;
    return report.roster.filter((r) => r.status === statusFilter);
  }, [report, statusFilter]);

  const handleExportHerd = () => {
    if (!report) return;
    setExporting('herd');
    try {
      exportHerdPDF({
        report,
        reproduction: stats?.reproduction ?? null,
        breedGMD: stats?.breedGMD ?? null,
        predictedCalvings: stats?.predictedCalvings ?? null,
      });
      toast.success('Relatório do rebanho exportado.');
    } catch (e) {
      console.error(e);
      toast.error('Erro ao gerar PDF. Tente novamente.');
    } finally {
      setExporting(null);
    }
  };

  const handleExportRoster = () => {
    if (!report) return;
    setExporting('roster');
    try {
      exportHerdRosterPDF(filteredRoster);
      toast.success('Relação de animais exportada.');
    } catch (e) {
      console.error(e);
      toast.error('Erro ao gerar PDF. Tente novamente.');
    } finally {
      setExporting(null);
    }
  };

  if (isLoading) return <ReportsSkeleton />;

  if (!report) {
    return (
      <div className="p-6 md:p-10 max-w-screen-2xl">
        <EmptyState
          icon={AlertCircle}
          title="Não foi possível carregar os relatórios"
          description="O resumo do rebanho não pôde ser carregado agora. Verifique sua conexão e atualize a página."
        />
      </div>
    );
  }

  const { overview, distribution, performers } = report;
  const reproduction = stats?.reproduction;
  const breedGMD = stats?.breedGMD ?? [];
  const upcomingCalvings = stats?.predictedCalvings ?? [];

  return (
    <div className="p-6 md:p-10 max-w-screen-2xl">

      {/* ── Header ─────────────────────────────────────────────── */}
      <PageHeader
        className="mb-6"
        title="Relatórios"
        description="Resumo do rebanho e exportação de relatórios em PDF"
        actions={
          <Button onClick={handleExportHerd} disabled={exporting !== null} className="gap-2">
            {exporting === 'herd' ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4" />}
            {exporting === 'herd' ? 'Gerando PDF…' : 'Exportar PDF'}
          </Button>
        }
      />

      {/* ── Overview strip ─────────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-border rounded-xl overflow-hidden border mb-10">
        <div className="bg-card p-5 flex flex-col gap-2.5">
          <span className="text-[13px] font-medium text-muted-foreground">Total de Animais</span>
          <div className="text-[28px] leading-none font-extrabold tabular-nums text-ink">
            {overview.total}
          </div>
          <p className="text-xs text-muted-foreground mt-auto">{overview.active} ativos</p>
        </div>
        <div className="bg-card p-5 flex flex-col gap-2.5">
          <span className="text-[13px] font-medium text-muted-foreground">Peso Médio (rebanho ativo)</span>
          <div className="text-[28px] leading-none font-extrabold tabular-nums text-ink">
            {overview.averageWeight != null ? formatKg(overview.averageWeight) : 'N/A'}
          </div>
          <p className="text-xs text-muted-foreground mt-auto">por peso atual registrado</p>
        </div>
        <div className="bg-card p-5 flex flex-col gap-2.5">
          <span className="text-[13px] font-medium text-muted-foreground">Peso Médio · Fêmea</span>
          <div className="text-[28px] leading-none font-extrabold tabular-nums text-ink">
            {overview.averageWeightFemale != null ? formatKg(overview.averageWeightFemale) : 'N/A'}
          </div>
          <p className="text-xs text-muted-foreground mt-auto">animais ativos</p>
        </div>
        <div className="bg-card p-5 flex flex-col gap-2.5">
          <span className="text-[13px] font-medium text-muted-foreground">Peso Médio · Macho</span>
          <div className="text-[28px] leading-none font-extrabold tabular-nums text-ink">
            {overview.averageWeightMale != null ? formatKg(overview.averageWeightMale) : 'N/A'}
          </div>
          <p className="text-xs text-muted-foreground mt-auto">animais ativos</p>
        </div>
      </div>

      <div className="space-y-10">

        {/* ── Composição do rebanho ────────────────────────────── */}
        <section>
          <SectionHead icon={PieChartIcon} title="Composição do rebanho" sub="Distribuição por status e por faixa etária" />
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold text-ink">Por status</CardTitle>
              </CardHeader>
              <CardContent>
                <HerdStatusDonut data={distribution.byStatus} />
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold text-ink">Por faixa etária (ativos)</CardTitle>
              </CardHeader>
              <CardContent>
                <HerdAgeDistribution data={distribution.byClass} />
              </CardContent>
            </Card>
          </div>
        </section>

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
                      {reproduction?.pregnancyRate != null ? `${reproduction.pregnancyRate}%` : 'N/A'}
                    </p>
                    <p className="text-xs text-muted-foreground">positivas / insem.</p>
                  </div>
                  <div className="px-4 space-y-1">
                    <p className="text-xs text-muted-foreground uppercase tracking-wide">IEP</p>
                    <p className="text-2xl font-bold tabular-nums text-ink">
                      {reproduction?.avgIEPDays ? `${reproduction.avgIEPDays}` : 'N/A'}
                    </p>
                    <p className="text-xs text-muted-foreground">dias (média)</p>
                  </div>
                  <div className="pl-4 space-y-1">
                    <p className="text-xs text-muted-foreground uppercase tracking-wide">IPP</p>
                    <p className="text-2xl font-bold tabular-nums text-ink">
                      {reproduction?.avgIPPDays ? `${Math.round(reproduction.avgIPPDays / 30)}` : 'N/A'}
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
                    <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200 font-medium">
                      {upcomingCalvings.length} {upcomingCalvings.length === 1 ? 'vaca' : 'vacas'}
                    </Badge>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {upcomingCalvings.length > 0 ? (
                  <ul className="divide-y">
                    {upcomingCalvings.map((c) => (
                      <li key={`${c.bovineEarTag}-${c.expectedBirthDate}`} className="flex items-center justify-between py-2.5 gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="text-sm font-medium">{c.bovineEarTag}</span>
                          {c.bovineName && <span className="text-xs text-muted-foreground">{c.bovineName}</span>}
                          {c.bovineBreed && (
                            <Badge variant="outline" className="text-xs shrink-0 hidden sm:inline-flex">{c.bovineBreed}</Badge>
                          )}
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <span className="text-xs text-muted-foreground hidden md:block">
                            {new Date(c.expectedBirthDate + 'T00:00:00').toLocaleDateString('pt-BR')}
                          </span>
                          <Badge variant="outline" className="text-xs font-semibold min-w-[4.5rem] justify-center bg-emerald-50 text-emerald-700 border-emerald-200">
                            {c.daysUntilBirth < 0 ? 'Atrasado' : `${c.daysUntilBirth}d`}
                          </Badge>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="flex flex-col items-center justify-center py-6 text-center gap-2">
                    <Baby className="h-8 w-8 text-muted-foreground/25" />
                    <p className="text-sm text-muted-foreground">Nenhum parto esperado nos próximos 30 dias</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </section>

        {/* ── Desempenho ───────────────────────────────────────── */}
        <section>
          <SectionHead icon={TrendingUp} title="Desempenho" sub="Ganho médio diário por raça e por animal" />
          <div className="grid gap-4 lg:grid-cols-3">
            <Card className="lg:col-span-1">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold text-ink">GMD por raça</CardTitle>
              </CardHeader>
              <CardContent>
                <BreedGMDChart data={breedGMD} />
              </CardContent>
            </Card>

            <Card className="lg:col-span-1">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold text-ink">Maiores GMD</CardTitle>
              </CardHeader>
              <CardContent>
                <PerformerList rows={performers.topGMD} empty="Sem dados de GMD suficientes." />
              </CardContent>
            </Card>

            <Card className="lg:col-span-1">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold text-ink">Menores GMD</CardTitle>
              </CardHeader>
              <CardContent>
                <PerformerList rows={performers.bottomGMD} empty="Sem dados de GMD suficientes." />
              </CardContent>
            </Card>
          </div>
        </section>

        {/* ── Relação de animais ───────────────────────────────── */}
        <section>
          <SectionHead icon={TableIcon} title="Relação de animais" sub="Roster completo com idade, classe e peso atual" />
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between flex-wrap gap-3">
                <CardTitle className="text-sm font-semibold text-ink flex items-center gap-2">
                  <FileText className="h-4 w-4 text-muted-foreground" />
                  {filteredRoster.length} animai{filteredRoster.length !== 1 ? 's' : ''}
                </CardTitle>
                <div className="flex items-center gap-2">
                  <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger size="sm" className="w-[170px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {STATUS_OPTIONS.map((o) => (
                        <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-2"
                    onClick={handleExportRoster}
                    disabled={exporting !== null || filteredRoster.length === 0}
                  >
                    {exporting === 'roster' ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4" />}
                    Exportar relação
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {filteredRoster.length > 0 ? (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Brinco</TableHead>
                        <TableHead>Nome</TableHead>
                        <TableHead>Sexo</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Raça</TableHead>
                        <TableHead>Idade</TableHead>
                        <TableHead>Classe</TableHead>
                        <TableHead className="text-right">Peso atual</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredRoster.map((r) => (
                        <TableRow key={r.earTag}>
                          <TableCell className="font-medium tabular-nums">{r.earTag}</TableCell>
                          <TableCell className="text-muted-foreground">{r.name || '—'}</TableCell>
                          <TableCell><SexBadge sex={r.sex as any} /></TableCell>
                          <TableCell><StatusBadge status={r.status as any} /></TableCell>
                          <TableCell>{r.breed || '—'}</TableCell>
                          <TableCell className="tabular-nums">{ageLabel(r.ageMonths)}</TableCell>
                          <TableCell className="text-muted-foreground">{classLabel[r.classification] ?? '—'}</TableCell>
                          <TableCell className="text-right tabular-nums">
                            {r.currentWeight != null ? `${r.currentWeight} kg` : '—'}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-8 text-center gap-2">
                  <TableIcon className="h-8 w-8 text-muted-foreground/25" />
                  <p className="text-sm text-muted-foreground">
                    Nenhum animal para o filtro selecionado.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </section>
      </div>
    </div>
  );
}

// ─── Performer list ──────────────────────────────────────────────────────────

function PerformerList({ rows, empty }: { rows: HerdRosterRow[]; empty: string }) {
  if (!rows || rows.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-6 text-center gap-2">
        <TrendingUp className="h-8 w-8 text-muted-foreground/25" />
        <p className="text-sm text-muted-foreground">{empty}</p>
      </div>
    );
  }
  return (
    <ul className="divide-y">
      {rows.map((r) => (
        <li key={r.earTag} className="flex items-center justify-between py-2.5 gap-3">
          <div className="min-w-0">
            <span className="text-sm font-medium">{r.earTag}</span>
            {r.name && <span className="text-xs text-muted-foreground ml-1.5">{r.name}</span>}
            {r.breed && (
              <Badge variant="outline" className="text-xs ml-2 hidden sm:inline-flex">{r.breed}</Badge>
            )}
          </div>
          <span className="text-sm font-semibold tabular-nums text-ink shrink-0">
            {r.gmd != null ? `${r.gmd.toLocaleString("pt-BR", { minimumFractionDigits: 3, maximumFractionDigits: 3 })} kg/d` : '—'}
          </span>
        </li>
      ))}
    </ul>
  );
}
