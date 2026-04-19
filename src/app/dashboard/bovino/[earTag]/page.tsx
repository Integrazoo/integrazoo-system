'use client';

import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState, useMemo, ReactNode } from 'react';
import { toast } from 'sonner';

import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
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

import BasicInfoBlock from '@/components/bovine/basic_info_block';
import BirthInfoBlock from '@/components/bovine/birth_info_block';
import GenealogyBlock from '@/components/bovine/genealogy_info_block';
import WeighingHistoryBlock from '@/components/bovine/weighing_info_block';
import { SexBadge, StatusBadge } from '@/components/bovine/bovine_badges';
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
  Tag,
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
      router.push('/dashboard/rebanho');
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
      <div className="container mx-auto px-4 py-8 max-w-5xl">
        <Card className="border-destructive bg-destructive/5">
          <CardContent className="p-6 text-destructive font-medium">
            {error}
          </CardContent>
        </Card>
      </div>
    );

  if (!bovine)
    return (
      <div className="container mx-auto px-4 py-8 text-muted-foreground">
        Bovino não encontrado.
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
      />

      {/* ── Tabbed Sections ───────────────────────────────────────────── */}
      <Tabs defaultValue="identificacao" className="space-y-6">
        <div className="relative">
          <TabsList className="flex w-full overflow-x-auto justify-start !h-auto p-1 no-scrollbar">
            <TabsTrigger
              value="identificacao"
              className="flex items-center gap-1.5 py-2 px-3 text-sm whitespace-nowrap"
            >
              <Info className="h-3.5 w-3.5 hidden sm:inline" />
              Identificação
            </TabsTrigger>
            <TabsTrigger
              value="pesagens"
              className="flex items-center gap-1.5 py-2 px-3 text-sm whitespace-nowrap"
            >
              <BarChart3 className="h-3.5 w-3.5 hidden sm:inline" />
              Pesagens
              {weighings && weighings.length > 0 && (
                <CountBadge value={weighings.length} />
              )}
            </TabsTrigger>
            <TabsTrigger
              value="genealogia"
              className="flex items-center gap-1.5 py-2 px-3 text-sm whitespace-nowrap"
            >
              <GitBranch className="h-3.5 w-3.5 hidden sm:inline" />
              Genealogia
            </TabsTrigger>
            <TabsTrigger
              value="sanidade"
              className="flex items-center gap-1.5 py-2 px-3 text-sm whitespace-nowrap"
            >
              <ShieldCheck className="h-3.5 w-3.5 hidden sm:inline" />
              Sanidade
              {healthEventCount > 0 && <CountBadge value={healthEventCount} />}
            </TabsTrigger>
            <TabsTrigger
              value="timeline"
              className="flex items-center gap-1.5 py-2 px-3 text-sm whitespace-nowrap"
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
                className="flex items-center gap-1.5 py-2 px-3 text-sm whitespace-nowrap"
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
        </TabsContent>

        <TabsContent
          value="pesagens"
          className="mt-0 animate-in fade-in-0 duration-200"
        >
          <WeighingHistoryBlock
            bovineData={bovine}
            initialWeighingData={weighings}
            onSave={handleCreateWeighing}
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
          <HealthEventsBlock bovineEarTag={earTag} />
        </TabsContent>

        <TabsContent
          value="timeline"
          className="mt-0 animate-in fade-in-0 duration-200"
        >
          <Card className="overflow-hidden">
            <CardContent className="pt-6 px-4 sm:px-6">
              <TimelineBlock bovineEarTag={earTag} />
            </CardContent>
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
}) {
  const { exportPDF, loading: exporting } = useBovineExport({
    bovine,
    weighings,
    reproStats,
  });

  return (
    <Card className="mb-6 overflow-hidden border bg-card relative">
      <CardContent className="relative p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div className="flex-1 min-w-0">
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
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <Badge
                variant="outline"
                className="flex items-center gap-1.5 text-sm font-semibold bg-muted/40"
              >
                <Tag className="h-3.5 w-3.5" />
                <span className="font-mono tracking-wide">
                  {bovine.earTag}
                </span>
              </Badge>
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
          />
          <MetricCard
            icon={<TrendingUp className="h-3.5 w-3.5" />}
            label="GMD"
            value={gmd}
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
            />
          )}
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function CountBadge({ value }: { value: number }) {
  return (
    <span className="ml-1 inline-flex items-center justify-center rounded-full bg-primary/15 text-primary text-[10px] font-bold px-1.5 min-w-[18px] h-[18px] data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
      {value}
    </span>
  );
}

function MetricCard({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="group rounded-lg border bg-card p-3 sm:p-4 transition-colors duration-200 hover:border-primary/40">
      <div className="flex items-center gap-1.5 text-[10px] sm:text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
        <span className="text-primary">{icon}</span>
        <span className="truncate">{label}</span>
      </div>
      <div className="mt-1 text-lg sm:text-xl font-bold tracking-tight truncate tabular-nums animate-in fade-in duration-300">
        {value}
      </div>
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
    <Card className="overflow-hidden">
      <CardContent className="p-0">
        <div className="grid md:grid-cols-3 divide-y md:divide-y-0 md:divide-x">
          <ReproStatTile
            icon={<Heart className="h-4 w-4" />}
            label="Taxa de Prenhez"
            value={
              reproStats?.pregnancyRate != null
                ? `${reproStats.pregnancyRate}%`
                : 'N/A'
            }
          />
          <ReproStatTile
            icon={<CalendarDays className="h-4 w-4" />}
            label="IEP (média)"
            value={avgIEP != null ? `${avgIEP} dias` : 'N/A'}
          />
          <ReproStatTile
            icon={<Clock className="h-4 w-4" />}
            label="IPP"
            value={
              reproStats?.ippDays
                ? `${Math.round(reproStats.ippDays / 30)} meses`
                : 'N/A'
            }
          />
        </div>
      </CardContent>
    </Card>
  );
}

function ReproStatTile({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="p-6 space-y-2">
      <div className="flex items-center gap-2 text-muted-foreground">
        <span className="text-primary">{icon}</span>
        <span className="text-xs font-medium uppercase tracking-wider">
          {label}
        </span>
      </div>
      <p className="text-3xl font-bold tabular-nums">{value}</p>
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
