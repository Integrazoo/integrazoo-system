'use client';

import { useParams } from 'next/navigation';
import { Bovine, bovineZodSchema, Weighing, weighingZodSchema, weighingZodSchemaArray } from '@/lib/validators';
import { useEffect, useState } from 'react';

import { Card, CardContent, CardHeader} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import BasicInfoBlock from '@/components/bovine/basic_info_block';
import BirthInfoBlock from '@/components/bovine/birth_info_block';
import GenealogyBlock from '@/components/bovine/genealogy_info_block';
import WeighingHistoryBlock from '@/components/bovine/weighing_info_block';


export default function BovineDetailPage() {
    const params = useParams();
    const earTag = params.earTag as string;

    const [bovine, setBovine] = useState<Bovine | null>(null);
    const [weighings, setWeighings] = useState<Weighing[] | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!earTag) return;

        const fetchBovineData = async () => {
            setLoading(true);
            setError(null);
            try {
                const response = await fetch(`/api/bovinos/${earTag}`);
                if (!response.ok) {
                    throw new Error('Falha ao buscar dados do bovino.');
                }
                const data = await response.json();
                const parsedData = bovineZodSchema.parse(data);
                setBovine(parsedData);
            } catch (err) {
                setError(err instanceof Error ? err.message : 'Ocorreu um erro desconhecido.');
            } finally {
                setLoading(false);
            }
        };

        const fetchWeighingData = async () => {
            setLoading(true);
            setError(null);
            try {
                const response = await fetch(`/api/bovinos/pesagens/${earTag}`);
                if (!response.ok) {
                    throw new Error('Falha ao buscar dados do bovino.');
                }
                const data = await response.json();
                const parsedData = weighingZodSchemaArray.parse(data);
                setWeighings(parsedData);
            } catch (err) {
                setError(err instanceof Error ? err.message : 'Ocorreu um erro desconhecido.');
            } finally {
                setLoading(false);
            }
        };

        fetchWeighingData();
        fetchBovineData();
    }, [earTag]);

    const handleUpdateBovine = async (updatedData: Partial<Bovine>) => {
        if (bovine) {
            const res = await fetch(`/api/bovinos/${bovine.earTag}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(updatedData),
            });
            if (!res.ok) {
                throw new Error('Falha ao buscar dados do bovino.');
            }
            const data = await res.json();
            const parsedData = bovineZodSchema.parse(data);
        }
    };

    const handleCreateWheaning = async (wheaning: Weighing) => {
        if (bovine) {
            const res = await fetch(`/api/bovinos/pesagens/${bovine.earTag}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(wheaning),
            });
            if (!res.ok) {
                throw new Error('Falha ao buscar dados do bovino.');
            }
            const data = await res.json();
            const parsedData = weighingZodSchema.parse(data);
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
                <BirthInfoBlock initialData={bovine} onSave={handleUpdateBovine} />
                <GenealogyBlock initialData={bovine} onSave={handleUpdateBovine} />
                <WeighingHistoryBlock bovineData={bovine} initialWeighingData={weighings} onSave={handleCreateWheaning}></WeighingHistoryBlock>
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