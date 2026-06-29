'use client';

import { useEffect, useState, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { PlusCircle, MapPin, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import type { PaddockWithStats } from '@/lib/models/paddock';
import { PaddockCard } from './_components/paddock-card';
import { PaddockDetail } from './_components/paddock-detail';
import { PaddockFormDialog } from '@/components/paddock/paddock-form-dialog';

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
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-extrabold tracking-tight leading-none text-[#1e3129]">
            Piquetes
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {isLoading
              ? 'Carregando…'
              : `${paddocks.length} piquete${paddocks.length !== 1 ? 's' : ''} · ${totalHead} cabeça${totalHead !== 1 ? 's' : ''}`}
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)} className="gap-2 bg-[#008754] hover:bg-[#006e43]">
          <PlusCircle className="h-4 w-4" />
          Novo piquete
        </Button>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-20 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin mr-2" /> Carregando…
        </div>
      ) : paddocks.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border-2 border-dashed border-[#e0ede8] py-16 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#f3f8f6]">
            <MapPin className="h-6 w-6 text-[#a8bfb8]" />
          </div>
          <div>
            <p className="font-semibold text-foreground">Nenhum piquete cadastrado</p>
            <p className="text-sm text-muted-foreground mt-0.5">
              Cadastre seu primeiro piquete para organizar o rebanho.
            </p>
          </div>
          <Button onClick={() => setCreateOpen(true)} className="mt-1 gap-2 bg-[#008754] hover:bg-[#006e43]">
            <PlusCircle className="h-4 w-4" /> Novo piquete
          </Button>
        </div>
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
