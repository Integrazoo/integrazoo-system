'use client';

import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';

import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import BasicInfoBlock from '@/components/bovine/basic_info_block';
import BirthInfoBlock from '@/components/bovine/birth_info_block';
import GenealogyBlock from '@/components/bovine/genealogy_info_block';
import WeighingHistoryBlock from '@/components/bovine/weighing_info_block';
import { paginatedWeighingResponseSchema, Weighing, weighingZodSchema } from '@/lib/models/wheaning';
import { Bovine, bovineZodSchema } from '@/lib/models/bovine';
import { useRouter } from 'next/navigation';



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
                    fetch(`/api/bovinos/pesagens?earTag=${earTag}`) 
                ]);

                if (!bovineRes.ok) throw new Error('Falha ao buscar dados do bovino.');
                if (!weighingRes.ok) throw new Error('Falha ao buscar pesagens do bovino.');

                const bovineData = await bovineRes.json();
                const weighingPaginatedData = await weighingRes.json();


                const parsedBovine = bovineZodSchema.parse(bovineData);
                const parsedWeighingResponse = paginatedWeighingResponseSchema.parse(weighingPaginatedData);
                
                setBovine(parsedBovine);
                setWeighings(parsedWeighingResponse.data); 
                // fetch reproduction stats
                try {
                    const reproRes = await fetch(`/api/bovinos/reproductive-event/stats?earTag=${encodeURIComponent(earTag)}`);
                    if (reproRes.ok) {
                        const reproJson = await reproRes.json();
                        setReproStats(reproJson);
                    }
                } catch (err) { console.error('Failed to fetch repro stats', err); }

            } catch (err) {
                setError(err instanceof Error ? err.message : 'Ocorreu um erro desconhecido.');
                console.error(err);
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, [earTag]);

    const handleUpdateBovine = async (updatedData: Partial<Bovine>) => {
        if (bovine) {
            const res = await fetch(`/api/bovinos/${bovine.earTag}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(updatedData),
            });
            if (!res.ok) {
                throw new Error('Falha ao atualizar dados do bovino.');
            }
            const data = await res.json();
            setBovine(bovineZodSchema.parse(data)); 
        }
    };

    const handleCreateWeighing = async (weighingData: Exclude<Weighing, 'id' | 'createdAt' | 'updatedAt' | 'bovineEarTag' | 'bovineUserId'>) => {
        if (bovine) {
            const payload = {
                ...weighingData,
                bovineEarTag: bovine.earTag
            };

            const res = await fetch(`/api/bovinos/pesagens`, { 
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            });
            
            if (!res.ok) {
                const errorData = await res.json();
                throw new Error(errorData.error || 'Falha ao criar nova pesagem.');
            }

            const newWeighing = await res.json();
            const parsedWeighing = weighingZodSchema.parse(newWeighing);

            setWeighings(prev => prev ? [parsedWeighing, ...prev] : [parsedWeighing]);
        }
    };

    if (loading) {
        return <BovineDetailSkeleton />;
    }

    if (error) {
        return <div className="container mx-auto p-4 text-red-500">{error}</div>;
    }

    if (!bovine) {
        return <div className="container mx-auto p-4">Bovino não encontrado.</div>;
    }

    return (
        <div className="container mx-auto p-4 md:p-6 lg:p-8 mb-28">
            <header className="mb-8">
                <h1 className="text-3xl font-bold tracking-tight">
                    {bovine.name ? `${bovine.name} (${bovine.earTag})` : `Bovino ${bovine.earTag}`}
                </h1>
                <p className="text-lg text-muted-foreground">Detalhes completos do animal</p>
            </header>

            <div className="space-y-6">
                <BasicInfoBlock initialData={bovine} onSave={handleUpdateBovine} />
                <Card>
                    <CardHeader>
                        <h3 className="text-sm font-medium">Estatísticas Reprodutivas</h3>
                    </CardHeader>
                    <CardContent>
                        <div className="grid gap-4 md:grid-cols-3">
                            <div>
                                <div className="text-xs text-muted-foreground">Taxa de Prenhez</div>
                                <div className="text-lg font-bold">{reproStats?.pregnancyRate !== null && reproStats?.pregnancyRate !== undefined ? `${reproStats.pregnancyRate}%` : 'N/A'}</div>
                            </div>
                            <div>
                                <div className="text-xs text-muted-foreground">IEP (média)</div>
                                <div className="text-lg font-bold">{reproStats?.intervalsDays && reproStats.intervalsDays.length ? `${Math.round(reproStats.intervalsDays.reduce((a: number, b: number) => a + b, 0) / reproStats.intervalsDays.length)} dias` : 'N/A'}</div>
                            </div>
                            <div>
                                <div className="text-xs text-muted-foreground">IPP</div>
                                <div className="text-lg font-bold">{reproStats?.ippDays ? `${Math.round(reproStats.ippDays / 30)} meses` : 'N/A'}</div>
                            </div>
                        </div>
                    </CardContent>
                </Card>
                <BirthInfoBlock initialData={bovine} onSave={handleUpdateBovine} />
                <GenealogyBlock initialData={bovine} onSave={handleUpdateBovine} />
                <WeighingHistoryBlock 
                    bovineData={bovine} 
                    initialWeighingData={weighings} 
                    onSave={handleCreateWeighing}
                />
            </div>
        </div>
    );
}

function BovineDetailSkeleton() {
    return (
        <div className="container mx-auto p-4 md:p-6 lg:p-8">
            <header className="mb-8">
                <Skeleton className="h-9 w-3/4" />
                <Skeleton className="h-6 w-1/2 mt-2" />
            </header>
            <div className="space-y-6">
                <Card>
                    <CardHeader>
                        <Skeleton className="h-6 w-1/4" />
                        <Skeleton className="h-4 w-2/4 mt-2" />
                    </CardHeader>
                    <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        <Skeleton className="h-12 w-full" />
                        <Skeleton className="h-12 w-full" />
                        <Skeleton className="h-12 w-full" />
                        <Skeleton className="h-12 w-full" />
                        <Skeleton className="h-12 w-full" />
                        <Skeleton className="h-12 w-full" />
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader>
                        <Skeleton className="h-6 w-1/4" />
                        <Skeleton className="h-4 w-2/4 mt-2" />
                    </CardHeader>
                    <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <Skeleton className="h-24 w-full" />
                        <Skeleton className="h-24 w-full" />
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader>
                        <Skeleton className="h-6 w-1/4" />
                        <Skeleton className="h-4 w-2/4 mt-2" />
                    </CardHeader>
                    <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <Skeleton className="h-12 w-full" />
                        <Skeleton className="h-12 w-full" />
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}