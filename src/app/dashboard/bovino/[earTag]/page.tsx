'use client';

import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useEffect, useState, useMemo, ReactNode } from 'react';
import { format } from 'date-fns';
import { toast } from 'sonner';

import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { InlineEditableField } from '@/components/ui/inline-editable-field';
import { SectionHead } from '@/components/ui/section-head';

import BasicInfoBlock from '@/components/bovine/basic_info_block';
import BirthInfoBlock from '@/components/bovine/birth_info_block';
import FinanceiroInfoBlock from '@/components/bovine/financeiro_info_block';
import GenealogyBlock from '@/components/bovine/genealogy_info_block';
import WeighingHistoryBlock from '@/components/bovine/weighing_info_block';
import { SexBadge, StatusBadge } from '@/components/bovine/bovine_badges';
import { EarTag as EarTagGlyph } from '@/components/landing/marks';
import { DeleteBovineAlert } from '@/components/bovine/delete-bovine-alert';
import {
  paginatedWeighingResponseSchema,
  Weighing,
  weighingZodSchema,
} from '@/lib/models/wheaning';
import { Bovine, bovineZodSchema } from '@/lib/models/bovine';
import { computeAge, computeGMD } from '@/lib/utils/bovine-calculations';

import {
  CalendarDays,
  Weight,
  TrendingUp,
  Info,
  GitBranch,
  BarChart3,
  Heart,
  ShieldCheck,
  Clock,
  MoreVertical,
  FileDown,
  Trash2,
  Loader2,
  Dna,
  Plus,
  AlertCircle,
  Search,
} from 'lucide-react';
import HealthEventsBlock from '@/components/health/health-events-block';
import TimelineBlock from '@/components/bovine/timeline-block';
import { useBovineExport } from '@/components/bovine/export-pdf-button';
import { cn } from '@/lib/utils';

// ─── Page Component ───────────────────────────────────────────────────────────

export default function BovineDetailPage() {
  const params = useParams();
  const router = useRouter();
  const earTag = params.earTag as string;

  const [bovine, setBovine] = useState<Bovine | null>(null);
  const [weighings, setWeighings] = useState<Weighing[] | null>(null);
  const [reproStats, setReproStats] = useState<any>(null);
  const [healthEventCount, setHealthEventCount] = useState<number>(0);
  const [timelineEventCount, setTimelineEventCount] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [activeTab, setActiveTab] = useState('identificacao');
  const [weighingAddSignal, setWeighingAddSignal] = useState(0);
  const [healthAddSignal, setHealthAddSignal] = useState(0);

  const handleQuickAddWeighing = () => {
    setActiveTab('pesagens');
    setWeighingAddSignal((s) => s + 1);
  };
  const handleQuickAddHealth = () => {
    setActiveTab('sanidade');
    setHealthAddSignal((s) => s + 1);
  };

  useEffect(() => {
    if (!earTag) return;
    const fetchData = async () => {
      setLoading(true);
      setError(null);
      try {
        const [bovineRes, weighingRes] = await Promise.all([
          fetch(`/api/bovinos/${earTag}`),
          fetch(`/api/bovinos/pesagens?earTag=${earTag}`),
        ]);
        if (!bovineRes.ok) throw new Error('Falha ao buscar dados do bovino.');
        if (!weighingRes.ok) throw new Error('Falha ao buscar pesagens do bovino.');

        const parsedBovine = bovineZodSchema.parse(await bovineRes.json());
        const parsedWeighingResponse = paginatedWeighingResponseSchema.parse(
          await weighingRes.json(),
        );
        setBovine(parsedBovine);
        setWeighings(parsedWeighingResponse.data);

        // Non-critical fetches
        try {
          const reproRes = await fetch(
            `/api/bovinos/reproductive-event/stats?earTag=${encodeURIComponent(earTag)}`,
          );
          if (reproRes.ok) setReproStats(await reproRes.json());
        } catch {
          /* non-critical */
        }

        try {
          const healthRes = await fetch(
            `/api/bovinos/saude?earTag=${encodeURIComponent(earTag)}&limit=1`,
          );
          if (healthRes.ok) {
            const healthJson = await healthRes.json();
            setHealthEventCount(
              healthJson.pagination?.totalItems ?? healthJson.data?.length ?? 0,
            );
          }
        } catch {
          /* non-critical */
        }

        try {
          const timelineRes = await fetch(
            `/api/bovinos/timeline?earTag=${encodeURIComponent(earTag)}`,
          );
          if (timelineRes.ok) {
            const timelineJson = await timelineRes.json();
            setTimelineEventCount(timelineJson.data?.length ?? 0);
          }
        } catch {
          /* non-critical */
        }
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Ocorreu um erro desconhecido.',
        );
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [earTag]);

  const age = useMemo(() => computeAge(bovine?.dateOfBirth), [bovine?.dateOfBirth]);
  const gmd = useMemo(() => computeGMD(weighings ?? []), [weighings]);

  const currentWeight = useMemo(() => {
    if (!weighings || weighings.length === 0) return null;
    const sorted = [...weighings].sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
    );
    return Number(sorted[0].weightKG);
  }, [weighings]);

  const handleUpdateBovine = async (updatedData: Partial<Bovine>) => {
    if (!bovine) return;
    const res = await fetch(`/api/bovinos/${bovine.earTag}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updatedData),
    });
    if (!res.ok) {
      toast.error('Falha ao atualizar dados do bovino.');
      throw new Error('Falha ao atualizar dados do bovino.');
    }
    setBovine(bovineZodSchema.parse(await res.json()));
    toast.success('Dados atualizados com sucesso!');
  };

  const handleCreateWeighing = async (
    weighingData: Exclude<
      Weighing,
      'id' | 'createdAt' | 'updatedAt' | 'bovineEarTag' | 'bovineUserId'
    >,
  ) => {
    if (!bovine) return;
    const res = await fetch(`/api/bovinos/pesagens`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...weighingData, bovineEarTag: bovine.earTag }),
    });
    if (!res.ok) {
      const errData = await res.json();
      toast.error(errData.error || 'Falha ao criar pesagem.');
      throw new Error(errData.error || 'Falha ao criar pesagem.');
    }
    const newWeighing = weighingZodSchema.parse(await res.json());
    setWeighings((prev) => (prev ? [newWeighing, ...prev] : [newWeighing]));
    toast.success('Pesagem registrada com sucesso!');
  };

  const handleDeleteBovine = async () => {
    if (!bovine) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/bovinos/${bovine.earTag}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error('Falha ao excluir bovino.');
      toast.success('Bovino excluído com sucesso!');
      // Navigation is param-based (?pagina=rebanho); /dashboard/rebanho 404s.
      router.push('/dashboard?pagina=rebanho');
    } catch {
      toast.error('Falha ao excluir bovino.');
    } finally {
      setIsDeleting(false);
      setDeleteOpen(false);
    }
  };

  if (loading) return <BovineDetailSkeleton />;

  if (error)
    return (
      <div className="container mx-auto px-4 py-10 max-w-5xl">
        <EmptyState
          icon={AlertCircle}
          title="Não foi possível carregar este animal"
          description={error}
          action={
            <Button variant="outline" asChild>
              <Link href="/dashboard?pagina=rebanho">Voltar ao rebanho</Link>
            </Button>
          }
        />
      </div>
    );

  if (!bovine)
    return (
      <div className="container mx-auto px-4 py-10 max-w-5xl">
        <EmptyState
          icon={Search}
          title="Animal não encontrado"
          description="Não localizamos um animal com este brinco no seu rebanho. Ele pode ter sido excluído ou o brinco pode estar incorreto."
          action={
            <Button variant="outline" asChild>
              <Link href="/dashboard?pagina=rebanho">Voltar ao rebanho</Link>
            </Button>
          }
        />
      </div>
    );

  const isFemale = bovine.sex === 'fêmea';

  return (
    <div className="container mx-auto px-4 py-6 md:px-6 lg:px-8 mb-28 max-w-5xl">
      {/* ── Hero Card ─────────────────────────────────────────────────── */}
      <HeroCard
        bovine={bovine}
        weighings={weighings ?? []}
        reproStats={reproStats}
        age={age}
        gmd={gmd}
        currentWeight={currentWeight}
        isFemale={isFemale}
        onUpdate={handleUpdateBovine}
        onRequestDelete={() => setDeleteOpen(true)}
        onQuickAddWeighing={handleQuickAddWeighing}
        onQuickAddHealth={handleQuickAddHealth}
      />

      {/* ── Tabbed Sections ───────────────────────────────────────────── */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <div className="relative">
          <TabsList className="!bg-card border border-border rounded-xl p-1.5 flex w-full overflow-x-auto justify-start !h-auto no-scrollbar gap-1 shadow-none">
            <TabsTrigger
              value="identificacao"
              className="group flex items-center gap-1.5 py-2 px-3 text-sm whitespace-nowrap rounded-lg text-muted-foreground data-[state=active]:!bg-primary data-[state=active]:!text-white data-[state=active]:!shadow-none data-[state=active]:!border-transparent"
            >
              <Info className="h-3.5 w-3.5 hidden sm:inline" />
              Identificação
            </TabsTrigger>
            <TabsTrigger
              value="pesagens"
              className="group flex items-center gap-1.5 py-2 px-3 text-sm whitespace-nowrap rounded-lg text-muted-foreground data-[state=active]:!bg-primary data-[state=active]:!text-white data-[state=active]:!shadow-none data-[state=active]:!border-transparent"
            >
              <BarChart3 className="h-3.5 w-3.5 hidden sm:inline" />
              Pesagens
              {weighings && weighings.length > 0 && (
                <CountBadge value={weighings.length} />
              )}
            </TabsTrigger>
            <TabsTrigger
              value="genealogia"
              className="group flex items-center gap-1.5 py-2 px-3 text-sm whitespace-nowrap rounded-lg text-muted-foreground data-[state=active]:!bg-primary data-[state=active]:!text-white data-[state=active]:!shadow-none data-[state=active]:!border-transparent"
            >
              <GitBranch className="h-3.5 w-3.5 hidden sm:inline" />
              Genealogia
            </TabsTrigger>
            <TabsTrigger
              value="sanidade"
              className="group flex items-center gap-1.5 py-2 px-3 text-sm whitespace-nowrap rounded-lg text-muted-foreground data-[state=active]:!bg-primary data-[state=active]:!text-white data-[state=active]:!shadow-none data-[state=active]:!border-transparent"
            >
              <ShieldCheck className="h-3.5 w-3.5 hidden sm:inline" />
              Sanidade
              {healthEventCount > 0 && <CountBadge value={healthEventCount} />}
            </TabsTrigger>
            <TabsTrigger
              value="timeline"
              className="group flex items-center gap-1.5 py-2 px-3 text-sm whitespace-nowrap rounded-lg text-muted-foreground data-[state=active]:!bg-primary data-[state=active]:!text-white data-[state=active]:!shadow-none data-[state=active]:!border-transparent"
            >
              <Clock className="h-3.5 w-3.5 hidden sm:inline" />
              Histórico
              {timelineEventCount > 0 && (
                <CountBadge value={timelineEventCount} />
              )}
            </TabsTrigger>
            {isFemale && (
              <TabsTrigger
                value="reproducao"
                className="group flex items-center gap-1.5 py-2 px-3 text-sm whitespace-nowrap rounded-lg text-muted-foreground data-[state=active]:!bg-primary data-[state=active]:!text-white data-[state=active]:!shadow-none data-[state=active]:!border-transparent"
              >
                <Heart className="h-3.5 w-3.5 hidden sm:inline" />
                Reprodução
              </TabsTrigger>
            )}
          </TabsList>
        </div>

        <TabsContent
          value="identificacao"
          className="space-y-6 mt-0 animate-in fade-in-0 duration-200"
        >
          <BasicInfoBlock initialData={bovine} onSave={handleUpdateBovine} />
          <BirthInfoBlock initialData={bovine} onSave={handleUpdateBovine} />
          <FinanceiroInfoBlock
            bovineEarTag={bovine.earTag}
            acquisitionCost={bovine.acquisitionCost as string | number | null | undefined}
          />

        </TabsContent>

        <TabsContent
          value="pesagens"
          className="mt-0 animate-in fade-in-0 duration-200"
        >
          <WeighingHistoryBlock
            bovineData={bovine}
            initialWeighingData={weighings}
            onSave={handleCreateWeighing}
            openAddSignal={weighingAddSignal}
          />
        </TabsContent>

        <TabsContent
          value="genealogia"
          className="mt-0 animate-in fade-in-0 duration-200"
        >
          <GenealogyBlock initialData={bovine} onSave={handleUpdateBovine} />
        </TabsContent>

        <TabsContent
          value="sanidade"
          className="mt-0 animate-in fade-in-0 duration-200"
        >
          <HealthEventsBlock bovineEarTag={earTag} openAddSignal={healthAddSignal} />
        </TabsContent>

        <TabsContent
          value="timeline"
          className="mt-0 animate-in fade-in-0 duration-200"
        >
          <Card className="px-4 sm:px-6 py-5">
            <SectionHead
              icon={Clock}
              title="Histórico de eventos"
              sub="Tudo o que aconteceu com este animal, do mais recente ao mais antigo"
            />
            <TimelineBlock bovineEarTag={earTag} />
          </Card>
        </TabsContent>

        {isFemale && (
          <TabsContent
            value="reproducao"
            className="mt-0 animate-in fade-in-0 duration-200"
          >
            <ReproStatsCard reproStats={reproStats} />
          </TabsContent>
        )}
      </Tabs>

      <DeleteBovineAlert
        isOpen={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDeleteBovine}
        isDeleting={isDeleting}
        earTag={bovine.earTag}
      />
    </div>
  );
}

// ─── Hero Card ────────────────────────────────────────────────────────────────

function HeroCard({
  bovine,
  weighings,
  reproStats,
  age,
  gmd,
  currentWeight,
  isFemale,
  onUpdate,
  onRequestDelete,
  onQuickAddWeighing,
  onQuickAddHealth,
}: {
  bovine: Bovine;
  weighings: Weighing[];
  reproStats: any;
  age: string;
  gmd: string;
  currentWeight: number | null;
  isFemale: boolean;
  onUpdate: (data: Partial<Bovine>) => Promise<void>;
  onRequestDelete: () => void;
  onQuickAddWeighing: () => void;
  onQuickAddHealth: () => void;
}) {
  const { exportPDF, loading: exporting } = useBovineExport({
    bovine,
    weighings,
    reproStats,
  });

  const lastWeighingDate =
    weighings.length > 0
      ? format(
          new Date(
            [...weighings].sort(
              (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
            )[0].date,
          ),
          'dd/MM/yy',
        )
      : null;

  return (
    <Card className="mb-6 overflow-hidden border bg-card relative !py-0 !gap-0">
      <CardContent className="relative p-5 sm:p-6">
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-3">
          <Link
            href="/dashboard?pagina=rebanho"
            className="rounded hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Rebanho
          </Link>
          <span className="opacity-40" aria-hidden>
            ›
          </span>
          <span className="text-foreground font-semibold">
            {bovine.name || `Bovino ${bovine.earTag}`}
          </span>
        </div>
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div className="flex-1 min-w-0">
            {/* Brinco — the animal's identity, the unmistakable anchor */}
            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-light px-3 py-1 text-base font-bold tabular-nums tracking-wide text-primary-dark">
              <EarTagGlyph
                title="Brinco"
                style={{
                  width: 16,
                  height: 16,
                  color: 'currentColor',
                  ['--lp-hole' as string]: 'transparent',
                }}
              />
              {bovine.earTag}
            </span>
            <div className="mt-2">
              <InlineEditableField
                label=""
                variant="hero"
                value={bovine.name || ''}
                onSave={async (newName) => {
                  await onUpdate({ name: newName || undefined });
                }}
                formatDisplay={(v: string) => (
                  <span className="truncate">
                    {v || `Bovino ${bovine.earTag}`}
                  </span>
                )}
                placeholder={`Bovino ${bovine.earTag}`}
              />
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <SexBadge sex={bovine.sex} />
              <StatusBadge status={bovine.status} />
              {bovine.breed && (
                <Badge
                  variant="outline"
                  className="flex items-center gap-1.5 text-sm font-semibold bg-muted/40"
                >
                  <Dna className="h-3.5 w-3.5" />
                  {bovine.breed}
                </Badge>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2 self-start">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  className="h-9 w-9"
                  aria-label="Mais opções"
                >
                  <MoreVertical className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuItem
                  onClick={exportPDF}
                  disabled={exporting}
                  className="gap-2"
                >
                  {exporting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <FileDown className="h-4 w-4" />
                  )}
                  {exporting ? 'Gerando PDF…' : 'Exportar PDF'}
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  className="gap-2 text-destructive focus:text-destructive focus:bg-destructive/10"
                  onClick={onRequestDelete}
                >
                  <Trash2 className="h-4 w-4" />
                  Excluir bovino
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* ── Metric Strip ──────────────────────────────────────── */}
        <div
          className={cn(
            'mt-6 grid gap-3',
            isFemale ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-3',
          )}
        >
          <MetricCard
            icon={<CalendarDays className="h-3.5 w-3.5" />}
            label="Idade"
            value={age}
          />
          <MetricCard
            icon={<Weight className="h-3.5 w-3.5" />}
            label="Peso Atual"
            value={currentWeight ? `${currentWeight} kg` : 'N/A'}
            subValue={lastWeighingDate ? `Última: ${lastWeighingDate}` : undefined}
          />
          <MetricCard
            icon={<TrendingUp className="h-3.5 w-3.5" />}
            label="GMD"
            value={gmd}
            subValue="Ganho médio diário"
          />
          {isFemale && (
            <MetricCard
              icon={<Heart className="h-3.5 w-3.5" />}
              label="Taxa de Prenhez"
              value={
                reproStats?.pregnancyRate != null
                  ? `${reproStats.pregnancyRate}%`
                  : 'N/A'
              }
              subValue="Eventos reprodutivos"
            />
          )}
        </div>

        {/* ── Quick Actions ─────────────────────────────────────── */}
        <div className="mt-4 flex flex-col sm:flex-row gap-2">
          <Button onClick={onQuickAddWeighing} className="flex-1 gap-1.5">
            <Weight className="h-4 w-4" />
            <Plus className="h-3.5 w-3.5 -ml-1" />
            Nova Pesagem
          </Button>
          <Button
            variant="outline"
            onClick={onQuickAddHealth}
            className="flex-1 gap-1.5"
          >
            <ShieldCheck className="h-4 w-4" />
            <Plus className="h-3.5 w-3.5 -ml-1" />
            Nova Sanidade
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function CountBadge({ value }: { value: number }) {
  return (
    <span className="ml-1 inline-flex items-center justify-center rounded-full text-[10px] font-bold px-1.5 min-w-[18px] h-[18px] bg-border text-muted-foreground group-data-[state=active]:bg-white/25 group-data-[state=active]:text-white transition-colors">
      {value}
    </span>
  );
}

function MetricCard({
  icon,
  label,
  value,
  subValue,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  subValue?: string;
}) {
  const isNeg = typeof value === 'string' && value.startsWith('-');
  return (
    <div className="rounded-lg bg-muted/40 p-3 sm:p-4">
      <div className="flex items-center gap-2 mb-2">
        <div className="w-7 h-7 rounded-lg flex items-center justify-center bg-primary/10 text-primary shrink-0">
          {icon}
        </div>
        <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-muted-foreground truncate">
          {label}
        </span>
      </div>
      <div
        className={cn(
          'text-lg sm:text-xl font-extrabold tracking-tight truncate tabular-nums',
          isNeg && 'text-destructive',
        )}
      >
        {value}
      </div>
      {subValue && (
        <div className="text-[11px] text-muted-foreground mt-0.5 font-medium truncate">
          {subValue}
        </div>
      )}
    </div>
  );
}

function ReproStatsCard({ reproStats }: { reproStats: any }) {
  const avgIEP = reproStats?.intervalsDays?.length
    ? Math.round(
        reproStats.intervalsDays.reduce((a: number, b: number) => a + b, 0) /
          reproStats.intervalsDays.length,
      )
    : null;
  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
      <MetricCard
        icon={<Heart className="h-3.5 w-3.5" />}
        label="Taxa de Prenhez"
        value={
          reproStats?.pregnancyRate != null
            ? `${reproStats.pregnancyRate}%`
            : 'N/A'
        }
        subValue="Eventos reprodutivos"
      />
      <MetricCard
        icon={<CalendarDays className="h-3.5 w-3.5" />}
        label="IEP (média)"
        value={avgIEP != null ? `${avgIEP} dias` : 'N/A'}
      />
      <MetricCard
        icon={<Clock className="h-3.5 w-3.5" />}
        label="IPP"
        value={
          reproStats?.ippDays
            ? `${Math.round(reproStats.ippDays / 30)} meses`
            : 'N/A'
        }
      />
    </div>
  );
}

function BovineDetailSkeleton() {
  return (
    <div className="container mx-auto px-4 py-6 md:px-6 lg:px-8 max-w-5xl">
      <Card className="mb-6 border bg-card overflow-hidden">
        <CardContent className="p-5 sm:p-6 space-y-6">
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1 space-y-3">
              <Skeleton className="h-9 w-2/3" />
              <div className="flex items-center gap-2">
                <Skeleton className="h-5 w-20" />
                <Skeleton className="h-5 w-16" />
                <Skeleton className="h-5 w-14" />
              </div>
            </div>
            <Skeleton className="h-9 w-9 rounded-md" />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="rounded-xl border p-4 space-y-2 bg-background/60"
              >
                <Skeleton className="h-3 w-16" />
                <Skeleton className="h-7 w-20" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
      <Skeleton className="h-11 w-full mb-6 rounded-lg" />
      <div className="space-y-4">
        <Card className="overflow-hidden">
          <div className="border-b bg-muted/30 p-4">
            <Skeleton className="h-5 w-40" />
          </div>
          <CardContent className="p-6 grid grid-cols-1 md:grid-cols-3 gap-6">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="space-y-2">
                <Skeleton className="h-3 w-16" />
                <Skeleton className="h-5 w-24" />
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
