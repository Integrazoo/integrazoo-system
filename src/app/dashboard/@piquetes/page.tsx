'use client';

import { useEffect, useState, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { PlusCircle, MapPin } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/ui/page-header';
import { EmptyState } from '@/components/ui/empty-state';
import type { PaddockWithStats } from '@/lib/models/paddock';
import { PaddockCard } from './_components/paddock-card';
import { PaddockDetail } from './_components/paddock-detail';
import { PaddockFormDialog } from '@/components/paddock/paddock-form-dialog';

function PaddockGridSkeleton() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {Array.from({ length: 6 }).map((_, i) => (
        <div
          key={i}
          className="h-[168px] animate-pulse rounded-xl border border-border bg-muted/40"
        />
      ))}
    </div>
  );
}

export default function PiquetesPage() {
  const [paddocks, setPaddocks] = useState<PaddockWithStats[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  const fetchPaddocks = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/bovinos/piquetes');
      if (!res.ok) throw new Error('Falha ao carregar piquetes');
      const json = await res.json();
      setPaddocks(json.data ?? []);
    } catch {
      toast.error('Não foi possível carregar os piquetes.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPaddocks();
  }, [fetchPaddocks]);

  // Detail view.
  if (selectedId) {
    return (
      <div className="w-full p-6 md:p-10">
        <PaddockDetail
          paddockId={selectedId}
          onBack={() => {
            setSelectedId(null);
            fetchPaddocks();
          }}
          onChanged={fetchPaddocks}
        />
      </div>
    );
  }

  const totalHead = paddocks.reduce((sum, p) => sum + p.headCount, 0);

  return (
    <div className="w-full p-6 md:p-10 space-y-5">
      <PageHeader
        title="Piquetes"
        description={
          isLoading
            ? 'Carregando…'
            : `${paddocks.length} piquete${paddocks.length !== 1 ? 's' : ''} · ${totalHead} cabeça${totalHead !== 1 ? 's' : ''}`
        }
        actions={
          <Button size="lg" onClick={() => setCreateOpen(true)} className="gap-2">
            <PlusCircle className="h-4 w-4" />
            Novo piquete
          </Button>
        }
      />

      {isLoading ? (
        <PaddockGridSkeleton />
      ) : paddocks.length === 0 ? (
        <EmptyState
          icon={MapPin}
          title="Nenhum piquete cadastrado"
          description="Cadastre seu primeiro piquete para organizar o rebanho por área de pasto."
          action={
            <Button size="lg" onClick={() => setCreateOpen(true)} className="gap-2">
              <PlusCircle className="h-4 w-4" /> Novo piquete
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {paddocks.map((p) => (
            <PaddockCard key={p.id} paddock={p} onClick={() => setSelectedId(p.id)} />
          ))}
        </div>
      )}

      <PaddockFormDialog
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        onSaved={fetchPaddocks}
      />
    </div>
  );
}
