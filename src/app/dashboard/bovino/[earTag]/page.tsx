'use client';

import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useEffect, useState, useMemo, useRef, ReactNode } from 'react';
import { format } from 'date-fns';
import { toast } from 'sonner';

import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { InlineEditableField } from '@/components/ui/inline-editable-field';
import { InfoHint } from '@/components/ui/info-hint';
import { CollapsibleSection } from '@/components/bovine/collapsible-section';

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
  Pencil,
  AlertCircle,
  Search,
  type LucideIcon,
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
  const [weighingAddSignal, setWeighingAddSignal] = useState(0);
  const [healthAddSignal, setHealthAddSignal] = useState(0);

  // Which collapsible sections are open. Pesagens (the most-used daily task)
  // starts open; everything else is one tap away.
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    pesagens: true,
  });
  const sectionRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const toggleSection = (id: string) =>
    setOpenSections((prev) => ({ ...prev, [id]: !prev[id] }));

  const goToSection = (id: string) => {
    setOpenSections((prev) => ({ ...prev, [id]: true }));
    // Two frames: let the section expand, then scroll it under the sticky header.
    requestAnimationFrame(() =>
      requestAnimationFrame(() =>
        sectionRefs.current[id]?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        }),
      ),
    );
  };

  const handleQuickAddWeighing = () => {
    goToSection('pesagens');
    setWeighingAddSignal((s) => s + 1);
  };
  const handleQuickAddHealth = () => {
    goToSection('sanidade');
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

  // Quick-jump targets. Order matches the on-page section order below.
  const jumpTargets: { id: string; icon: LucideIcon; label: string }[] = [
    { id: 'dados', icon: Info, label: 'Dados' },
    { id: 'pesagens', icon: BarChart3, label: 'Pesagens' },
    { id: 'sanidade', icon: ShieldCheck, label: 'Saúde' },
    { id: 'genealogia', icon: GitBranch, label: 'Genealogia' },
    ...(isFemale
      ? [{ id: 'reproducao', icon: Heart, label: 'Reprodução' }]
      : []),
    { id: 'timeline', icon: Clock, label: 'Histórico' },
  ];

  const sectionWrapper = (id: string) => ({
    ref: (el: HTMLDivElement | null) => {
      sectionRefs.current[id] = el;
    },
    className: 'scroll-mt-32',
  });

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

      {/* ── Quick-jump chips (replaces hidden tabs) ───────────────────── */}
      <nav
        aria-label="Atalhos das seções"
        className="-mx-1 mb-5 flex gap-2 overflow-x-auto px-1 pb-1 no-scrollbar"
      >
        {jumpTargets.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => goToSection(t.id)}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-border bg-card px-3.5 py-2 text-[13px] font-semibold text-foreground transition-colors hover:border-primary/40 hover:bg-primary/5 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <t.icon className="h-4 w-4 text-primary" aria-hidden />
            {t.label}
          </button>
        ))}
      </nav>

      {/* ── Sections ──────────────────────────────────────────────────── */}
      <div className="space-y-3">
        <div {...sectionWrapper('dados')}>
          <CollapsibleSection
            icon={Info}
            title="Dados do animal"
            description="Identificação, nascimento e financeiro"
            open={!!openSections.dados}
            onToggle={() => toggleSection('dados')}
          >
            <div className="space-y-8">
              <div className="flex items-center gap-2 rounded-lg bg-primary-light/60 px-3 py-2 text-[13px] font-medium text-primary-dark">
                <Pencil className="h-3.5 w-3.5 shrink-0" aria-hidden />
                Toque em qualquer campo para editar.
              </div>
              <BasicInfoBlock initialData={bovine} onSave={handleUpdateBovine} />
              <BirthInfoBlock initialData={bovine} onSave={handleUpdateBovine} />
              <FinanceiroInfoBlock
                bovineEarTag={bovine.earTag}
                acquisitionCost={
                  bovine.acquisitionCost as string | number | null | undefined
                }
              />
            </div>
          </CollapsibleSection>
        </div>

        <div {...sectionWrapper('pesagens')}>
          <CollapsibleSection
            icon={BarChart3}
            title="Pesagens"
            description="Peso atual e evolução ao longo do tempo"
            badge={
              weighings && weighings.length > 0 ? (
                <CountChip value={weighings.length} />
              ) : undefined
            }
            open={!!openSections.pesagens}
            onToggle={() => toggleSection('pesagens')}
          >
            <WeighingHistoryBlock
              bovineData={bovine}
              initialWeighingData={weighings}
              onSave={handleCreateWeighing}
              openAddSignal={weighingAddSignal}
            />
          </CollapsibleSection>
        </div>

        <div {...sectionWrapper('sanidade')}>
          <CollapsibleSection
            icon={ShieldCheck}
            title="Saúde"
            description="Vacinas, vermifugações, tratamentos e exames"
            badge={
              healthEventCount > 0 ? (
                <CountChip value={healthEventCount} />
              ) : undefined
            }
            open={!!openSections.sanidade}
            onToggle={() => toggleSection('sanidade')}
          >
            <HealthEventsBlock
              bovineEarTag={earTag}
              openAddSignal={healthAddSignal}
            />
          </CollapsibleSection>
        </div>

        <div {...sectionWrapper('genealogia')}>
          <CollapsibleSection
            icon={GitBranch}
            title="Genealogia"
            description="Pais e filhos deste animal"
            open={!!openSections.genealogia}
            onToggle={() => toggleSection('genealogia')}
          >
            <GenealogyBlock initialData={bovine} onSave={handleUpdateBovine} />
          </CollapsibleSection>
        </div>

        {isFemale && (
          <div {...sectionWrapper('reproducao')}>
            <CollapsibleSection
              icon={Heart}
              title="Reprodução"
              description="Prenhez, partos e intervalos reprodutivos"
              open={!!openSections.reproducao}
              onToggle={() => toggleSection('reproducao')}
            >
              <ReproStats reproStats={reproStats} />
            </CollapsibleSection>
          </div>
        )}

        <div {...sectionWrapper('timeline')}>
          <CollapsibleSection
            icon={Clock}
            title="Histórico"
            description="Linha do tempo de tudo que aconteceu com o animal"
            badge={
              timelineEventCount > 0 ? (
                <CountChip value={timelineEventCount} />
              ) : undefined
            }
            open={!!openSections.timeline}
            onToggle={() => toggleSection('timeline')}
          >
            <TimelineBlock bovineEarTag={earTag} />
          </CollapsibleSection>
        </div>
      </div>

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
    <Card className="mb-5 overflow-hidden border bg-card relative !py-0 !gap-0">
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
            placeholder={age === 'Não informado'}
          />
          <MetricCard
            icon={<Weight className="h-3.5 w-3.5" />}
            label="Peso atual"
            value={currentWeight ? `${currentWeight} kg` : 'Sem registro'}
            placeholder={currentWeight == null}
            sub={lastWeighingDate ? `Última: ${lastWeighingDate}` : undefined}
          />
          <MetricCard
            icon={<TrendingUp className="h-3.5 w-3.5" />}
            label="Ganho por dia"
            value={gmd === 'N/A' ? 'Sem registro' : gmd}
            placeholder={gmd === 'N/A'}
            hint={
              <InfoHint title="Ganho Médio Diário (GMD)">
                Quantos quilos o animal ganha, em média, por dia. Calculado entre
                a primeira e a última pesagem registrada.
              </InfoHint>
            }
          />
          {isFemale && (
            <MetricCard
              icon={<Heart className="h-3.5 w-3.5" />}
              label="Prenhez"
              value={
                reproStats?.pregnancyRate != null
                  ? `${reproStats.pregnancyRate}%`
                  : 'Sem registro'
              }
              placeholder={reproStats?.pregnancyRate == null}
              hint={
                <InfoHint title="Taxa de prenhez">
                  Porcentagem de diagnósticos de gestação positivos entre os
                  eventos reprodutivos deste animal.
                </InfoHint>
              }
            />
          )}
        </div>

        {/* ── Quick Actions ─────────────────────────────────────── */}
        <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <Button
            onClick={onQuickAddWeighing}
            className="h-12 gap-2 text-[15px]"
          >
            <Plus className="h-5 w-5" />
            Registrar pesagem
          </Button>
          <Button
            variant="outline"
            onClick={onQuickAddHealth}
            className="h-12 gap-2 text-[15px]"
          >
            <Plus className="h-5 w-5" />
            Registrar saúde
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function CountChip({ value }: { value: number }) {
  return (
    <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-primary-light px-1.5 text-[11px] font-bold tabular-nums text-primary-dark">
      {value}
    </span>
  );
}

function MetricCard({
  icon,
  label,
  value,
  sub,
  hint,
  placeholder,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  sub?: string;
  hint?: ReactNode;
  /** No real data yet — render the value quiet so present numbers stand out. */
  placeholder?: boolean;
}) {
  const isNeg = !placeholder && typeof value === 'string' && value.startsWith('-');
  return (
    <div className="rounded-xl bg-muted/40 p-3.5 sm:p-4">
      <div className="mb-2 flex items-center gap-1.5">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
          {icon}
        </span>
        <span className="text-[13px] font-semibold leading-tight text-muted-foreground">
          {label}
        </span>
        {hint}
      </div>
      <div
        className={cn(
          placeholder
            ? 'text-base font-semibold text-muted-foreground/70'
            : 'text-xl sm:text-2xl font-extrabold tracking-tight tabular-nums',
          isNeg && 'text-destructive',
        )}
      >
        {value}
      </div>
      {sub && (
        <div className="mt-0.5 text-[12px] font-medium text-muted-foreground">
          {sub}
        </div>
      )}
    </div>
  );
}

function ReproStats({ reproStats }: { reproStats: any }) {
  const avgIEP = reproStats?.intervalsDays?.length
    ? Math.round(
        reproStats.intervalsDays.reduce((a: number, b: number) => a + b, 0) /
          reproStats.intervalsDays.length,
      )
    : null;
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      <MetricCard
        icon={<Heart className="h-3.5 w-3.5" />}
        label="Taxa de prenhez"
        value={
          reproStats?.pregnancyRate != null
            ? `${reproStats.pregnancyRate}%`
            : 'Sem registro'
        }
        placeholder={reproStats?.pregnancyRate == null}
        hint={
          <InfoHint title="Taxa de prenhez">
            Porcentagem de diagnósticos de gestação positivos entre os eventos
            reprodutivos deste animal.
          </InfoHint>
        }
      />
      <MetricCard
        icon={<CalendarDays className="h-3.5 w-3.5" />}
        label="Intervalo entre partos"
        value={avgIEP != null ? `${avgIEP} dias` : 'Sem registro'}
        placeholder={avgIEP == null}
        hint={
          <InfoHint title="Intervalo Entre Partos (IEP)">
            Tempo médio, em dias, entre um parto e o próximo. Quanto menor,
            melhor a eficiência reprodutiva da fêmea.
          </InfoHint>
        }
      />
      <MetricCard
        icon={<Clock className="h-3.5 w-3.5" />}
        label="Idade ao 1º parto"
        value={
          reproStats?.ippDays
            ? `${Math.round(reproStats.ippDays / 30)} meses`
            : 'Sem registro'
        }
        placeholder={!reproStats?.ippDays}
        hint={
          <InfoHint title="Idade ao Primeiro Parto (IPP)">
            Com quantos meses a fêmea teve o primeiro bezerro.
          </InfoHint>
        }
      />
    </div>
  );
}

function BovineDetailSkeleton() {
  return (
    <div className="container mx-auto px-4 py-6 md:px-6 lg:px-8 max-w-5xl">
      <Card className="mb-5 border bg-card overflow-hidden">
        <CardContent className="p-5 sm:p-6 space-y-6">
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1 space-y-3">
              <Skeleton className="h-7 w-24 rounded-full" />
              <Skeleton className="h-9 w-2/3" />
              <div className="flex items-center gap-2">
                <Skeleton className="h-5 w-20" />
                <Skeleton className="h-5 w-16" />
                <Skeleton className="h-5 w-14" />
              </div>
            </div>
            <Skeleton className="h-9 w-9 rounded-md" />
          </div>
          <div className="grid grid-cols-3 gap-3">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="rounded-xl bg-muted/40 p-4 space-y-2"
              >
                <Skeleton className="h-3 w-16" />
                <Skeleton className="h-7 w-20" />
              </div>
            ))}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <Skeleton className="h-12 w-full rounded-md" />
            <Skeleton className="h-12 w-full rounded-md" />
          </div>
        </CardContent>
      </Card>
      <div className="mb-5 flex gap-2">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-9 w-24 rounded-full" />
        ))}
      </div>
      <div className="space-y-3">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-[72px] w-full rounded-xl" />
        ))}
      </div>
    </div>
  );
}
