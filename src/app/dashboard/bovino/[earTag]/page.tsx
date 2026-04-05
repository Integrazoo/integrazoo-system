'use client';

import { useParams } from 'next/navigation';
import { useEffect, useState, useMemo, ReactNode } from 'react';
import { differenceInDays, differenceInMonths } from 'date-fns';
import { toast } from 'sonner';

import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import BasicInfoBlock from '@/components/bovine/basic_info_block';
import BirthInfoBlock from '@/components/bovine/birth_info_block';
import GenealogyBlock from '@/components/bovine/genealogy_info_block';
import WeighingHistoryBlock from '@/components/bovine/weighing_info_block';
import { SexBadge, StatusBadge } from '@/components/bovine/bovine_badges';
import { paginatedWeighingResponseSchema, Weighing, weighingZodSchema } from '@/lib/models/wheaning';
import { Bovine, bovineZodSchema } from '@/lib/models/bovine';

import { CalendarDays, Weight, TrendingUp, Tag, Info, GitBranch, BarChart3, Heart, ShieldCheck, Clock } from 'lucide-react';
import HealthEventsBlock from '@/components/health/health-events-block';
import TimelineBlock from '@/components/bovine/timeline-block';
import { ExportPDFButton } from '@/components/bovine/export-pdf-button';

// ─── Pure-frontend helpers ────────────────────────────────────────────────────

function computeAge(dob: Date | undefined | null): string {
    if (!dob) return 'Não informado';
    const now = new Date();
    const totalMonths = differenceInMonths(now, dob);
    const years = Math.floor(totalMonths / 12);
    const months = totalMonths % 12;
    if (years === 0 && months === 0) {
        const days = differenceInDays(now, dob);
        return `${days} dia${days !== 1 ? 's' : ''}`;
    }
    if (years === 0) return `${months} mês${months !== 1 ? 'es' : ''}`;
    if (months === 0) return `${years} ano${years !== 1 ? 's' : ''}`;
    return `${years}a ${months}m`;
}

function computeGMD(weighings: Weighing[]): string {
    if (weighings.length < 2) return 'N/A';
    const sorted = [...weighings].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    const first = sorted[0];
    const last = sorted[sorted.length - 1];
    const days = differenceInDays(new Date(last.date), new Date(first.date));
    if (days === 0) return 'N/A';
    const gmd = (Number(last.weightKG) - Number(first.weightKG)) / days;
    return `${gmd.toFixed(3)} kg/dia`;
}

// ─── Page Component ───────────────────────────────────────────────────────────

export default function BovineDetailPage() {
    const params = useParams();
    const earTag = params.earTag as string;

    const [bovine, setBovine] = useState<Bovine | null>(null);
    const [weighings, setWeighings] = useState<Weighing[] | null>(null);
    const [reproStats, setReproStats] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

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
                const parsedWeighingResponse = paginatedWeighingResponseSchema.parse(await weighingRes.json());
                setBovine(parsedBovine);
                setWeighings(parsedWeighingResponse.data);

                try {
                    const reproRes = await fetch(`/api/bovinos/reproductive-event/stats?earTag=${encodeURIComponent(earTag)}`);
                    if (reproRes.ok) setReproStats(await reproRes.json());
                } catch { /* non-critical */ }
            } catch (err) {
                setError(err instanceof Error ? err.message : 'Ocorreu um erro desconhecido.');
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
        const sorted = [...weighings].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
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

    const handleCreateWeighing = async (weighingData: Exclude<Weighing, 'id' | 'createdAt' | 'updatedAt' | 'bovineEarTag' | 'bovineUserId'>) => {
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
        setWeighings(prev => prev ? [newWeighing, ...prev] : [newWeighing]);
        toast.success('Pesagem registrada com sucesso!');
    };

    if (loading) return <BovineDetailSkeleton />;

    if (error) return (
        <div className="container mx-auto px-4 py-8 max-w-5xl">
            <Card className="border-destructive bg-destructive/5">
                <CardContent className="p-6 text-destructive font-medium">{error}</CardContent>
            </Card>
        </div>
    );

    if (!bovine) return (
        <div className="container mx-auto px-4 py-8 text-muted-foreground">Bovino não encontrado.</div>
    );

    const isFemale = bovine.sex === 'fêmea';

    return (
        <div className="container mx-auto px-4 py-6 md:px-6 lg:px-8 mb-28 max-w-5xl">

            {/* ── Hero Card ─────────────────────────────────────────────────── */}
            <Card className="mb-8 overflow-hidden border-0 bg-gradient-to-br from-emerald-50 to-white dark:from-emerald-950/30 dark:to-background shadow-md">
                <CardContent className="p-6">
                    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                        <div className="flex-1 min-w-0">
                            <h1 className="text-3xl font-bold tracking-tight">
                                {bovine.name || `Bovino ${bovine.earTag}`}
                            </h1>
                            <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                                <Tag className="h-3.5 w-3.5" />
                                <span className="font-mono font-medium tracking-wide">{bovine.earTag}</span>
                                <Separator orientation="vertical" className="h-4" />
                                <SexBadge sex={bovine.sex} />
                                <StatusBadge status={bovine.status} />
                            </div>
                        </div>
                        <div className="flex flex-row h-full gap-2 justify-center items-center">
                            {bovine.breed && (
                                <Badge variant="secondary" className="text-sm">
                                    {bovine.breed}
                                </Badge>
                            )}
                            <ExportPDFButton
                                bovine={bovine}
                                weighings={weighings ?? []}
                                reproStats={reproStats}
                            />
                        </div>
                    </div>

                    {/* ── Metric Strip ──────────────────────────────────────── */}
                    <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
                        <MetricCard
                            icon={<CalendarDays className="h-4 w-4 text-emerald-600" />}
                            label="Idade"
                            value={age}
                        />
                        <MetricCard
                            icon={<Weight className="h-4 w-4 text-emerald-600" />}
                            label="Peso Atual"
                            value={currentWeight ? `${currentWeight} kg` : 'N/A'}
                        />
                        <MetricCard
                            icon={<TrendingUp className="h-4 w-4 text-emerald-600" />}
                            label="GMD"
                            value={gmd}
                        />
                        <MetricCard
                            icon={<Heart className="h-4 w-4 text-emerald-600" />}
                            label="Taxa de Prenhez"
                            value={isFemale
                                ? (reproStats?.pregnancyRate != null ? `${reproStats.pregnancyRate}%` : 'N/A')
                                : '—'}
                        />
                    </div>
                </CardContent>
            </Card>

            {/* ── Tabbed Sections ───────────────────────────────────────────── */}
            <Tabs defaultValue="identificacao" className="space-y-6">
                <TabsList className={`grid w-full !h-full pb-1 ${isFemale ? 'grid-cols-6' : 'grid-cols-5'}`}>
                    <TabsTrigger value="identificacao" className="flex items-center gap-1.5 py-2.5 text-sm">
                        <Info className="h-3.5 w-3.5 hidden sm:inline" />
                        Identificação
                    </TabsTrigger>
                    <TabsTrigger value="pesagens" className="flex items-center gap-1.5 py-2.5 text-sm">
                        <BarChart3 className="h-3.5 w-3.5 hidden sm:inline" />
                        Pesagens
                    </TabsTrigger>
                    <TabsTrigger value="genealogia" className="flex items-center gap-1.5 py-2.5 text-sm">
                        <GitBranch className="h-3.5 w-3.5 hidden sm:inline" />
                        Genealogia
                    </TabsTrigger>
                    <TabsTrigger value="sanidade" className="flex items-center gap-1.5 py-2.5 text-sm">
                        <ShieldCheck className="h-3.5 w-3.5 hidden sm:inline" />
                        Sanidade
                    </TabsTrigger>
                    <TabsTrigger value="timeline" className="flex items-center gap-1.5 py-2.5 text-sm">
                        <Clock className="h-3.5 w-3.5 hidden sm:inline" />
                        Histórico
                    </TabsTrigger>
                    {isFemale && (
                        <TabsTrigger value="reproducao" className="flex items-center gap-1.5 py-2.5 text-sm">
                            <Heart className="h-3.5 w-3.5 hidden sm:inline" />
                            Reprodução
                        </TabsTrigger>
                    )}
                </TabsList>

                <TabsContent value="identificacao" className="space-y-6 mt-0">
                    <BasicInfoBlock initialData={bovine} onSave={handleUpdateBovine} />
                    <BirthInfoBlock initialData={bovine} onSave={handleUpdateBovine} />
                </TabsContent>

                <TabsContent value="pesagens" className="mt-0">
                    <WeighingHistoryBlock
                        bovineData={bovine}
                        initialWeighingData={weighings}
                        onSave={handleCreateWeighing}
                    />
                </TabsContent>

                <TabsContent value="genealogia" className="mt-0">
                    <GenealogyBlock initialData={bovine} onSave={handleUpdateBovine} />
                </TabsContent>

                <TabsContent value="sanidade" className="mt-0">
                    <HealthEventsBlock bovineEarTag={earTag} />
                </TabsContent>

                <TabsContent value="timeline" className="mt-0">
                    <TimelineBlock bovineEarTag={earTag} />
                </TabsContent>

                {isFemale && (
                    <TabsContent value="reproducao" className="mt-0">
                        <ReproStatsCard reproStats={reproStats} />
                    </TabsContent>
                )}
            </Tabs>
        </div>
    );
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function MetricCard({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
    return (
        <div className="rounded-xl bg-white dark:bg-card border p-4 shadow-sm space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                {icon}
                {label}
            </div>
            <div className="text-xl font-bold tracking-tight truncate">{value}</div>
        </div>
    );
}

function ReproStatsCard({ reproStats }: { reproStats: any }) {
    const avgIEP = reproStats?.intervalsDays?.length
        ? Math.round(reproStats.intervalsDays.reduce((a: number, b: number) => a + b, 0) / reproStats.intervalsDays.length)
        : null;
    return (
        <Card>
            <CardContent className="p-6 grid gap-6 md:grid-cols-3">
                <div className="space-y-1">
                    <p className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                        <Heart className="h-4 w-4" /> Taxa de Prenhez
                    </p>
                    <p className="text-3xl font-bold">
                        {reproStats?.pregnancyRate != null ? `${reproStats.pregnancyRate}%` : 'N/A'}
                    </p>
                </div>
                <div className="space-y-1">
                    <p className="text-sm font-medium text-muted-foreground">IEP (média)</p>
                    <p className="text-3xl font-bold">{avgIEP != null ? `${avgIEP} dias` : 'N/A'}</p>
                </div>
                <div className="space-y-1">
                    <p className="text-sm font-medium text-muted-foreground">IPP</p>
                    <p className="text-3xl font-bold">
                        {reproStats?.ippDays ? `${Math.round(reproStats.ippDays / 30)} meses` : 'N/A'}
                    </p>
                </div>
            </CardContent>
        </Card>
    );
}

function BovineDetailSkeleton() {
    return (
        <div className="container mx-auto px-4 py-6 md:px-6 lg:px-8 max-w-5xl">
            <Card className="mb-8 border-0 shadow-md">
                <CardContent className="p-6">
                    <Skeleton className="h-9 w-2/3 mb-2" />
                    <Skeleton className="h-5 w-1/3 mb-6" />
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        {[0, 1, 2, 3].map(i => (
                            <div key={i} className="rounded-xl border p-4 space-y-2">
                                <Skeleton className="h-3 w-16" />
                                <Skeleton className="h-7 w-20" />
                            </div>
                        ))}
                    </div>
                </CardContent>
            </Card>
            <Skeleton className="h-10 w-full mb-6 rounded-lg" />
            <div className="space-y-4">
                <Card>
                    <CardContent className="p-6 grid grid-cols-3 gap-4">
                        {[0, 1, 2, 3, 4, 5].map(i => <Skeleton key={i} className="h-12 w-full" />)}
                    </CardContent>
                </Card>
                <Card>
                    <CardContent className="p-6 grid grid-cols-2 gap-4">
                        {[0, 1].map(i => <Skeleton key={i} className="h-12 w-full" />)}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}