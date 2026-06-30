'use client';

import { useEffect, useState, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  ArrowLeft,
  Pencil,
  Trash2,
  ArrowRightLeft,
  Weight,
  Loader2,
  MapPin,
  Beef,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import type { Bovine } from '@/lib/models/bovine';
import { SexBadge } from '@/components/bovine/bovine_badges';
import { PaddockFormDialog } from '@/components/paddock/paddock-form-dialog';
import { MoveAnimalsDialog } from '@/components/paddock/move-animals-dialog';
import { BulkWeighingModal } from '@/components/weighing/bulk-weighing-modal';
import type { PaddockWithStats } from '@/lib/models/paddock';

type DetailPaddock = {
  id: string;
  name: string;
  areaHectares: number | null;
  forageType: string | null;
  notes: string | null;
  active: boolean;
};

interface PaddockDetailProps {
  paddockId: string;
  onBack: () => void;
  // Bubble up after edits/deletes/moves so the list refetches.
  onChanged: () => void;
}

export function PaddockDetail({ paddockId, onBack, onChanged }: PaddockDetailProps) {
  const [paddock, setPaddock] = useState<DetailPaddock | null>(null);
  const [animals, setAnimals] = useState<Bovine[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [editOpen, setEditOpen] = useState(false);
  const [moveOpen, setMoveOpen] = useState(false);
  const [weighOpen, setWeighOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchDetail = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/bovinos/piquetes/${paddockId}`);
      if (!res.ok) throw new Error('Falha ao carregar piquete');
      const json = await res.json();
      setPaddock(json.paddock);
      setAnimals(json.animals ?? []);
      setSelected(new Set());
    } catch {
      toast.error('Não foi possível carregar o piquete.');
    } finally {
      setIsLoading(false);
    }
  }, [paddockId]);

  useEffect(() => {
    fetchDetail();
  }, [fetchDetail]);

  const toggle = (earTag: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(earTag)) next.delete(earTag);
      else next.add(earTag);
      return next;
    });
  };

  const toggleAll = () => {
    setSelected((prev) =>
      prev.size === animals.length ? new Set() : new Set(animals.map((a) => a.earTag)),
    );
  };

  const handleDelete = async () => {
    if (!confirm('Excluir este piquete? Esta ação não pode ser desfeita.')) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/bovinos/piquetes/${paddockId}`, { method: 'DELETE' });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Falha ao excluir piquete.');
      toast.success('Piquete excluído.');
      onChanged();
      onBack();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao excluir piquete.');
    } finally {
      setIsDeleting(false);
    }
  };

  const selectedTags = Array.from(selected);
  const allAnimalTags = animals.map((a) => a.earTag);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20 text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin mr-2" /> Carregando…
      </div>
    );
  }

  if (!paddock) {
    return (
      <div className="py-20 text-center text-muted-foreground">
        Piquete não encontrado.
        <div className="mt-4">
          <Button variant="outline" onClick={onBack}>
            <ArrowLeft className="mr-2 h-4 w-4" /> Voltar
          </Button>
        </div>
      </div>
    );
  }

  const asStats: PaddockWithStats = {
    id: paddock.id,
    name: paddock.name,
    areaHectares: paddock.areaHectares,
    forageType: paddock.forageType,
    notes: paddock.notes,
    active: paddock.active,
    createdAt: '',
    updatedAt: '',
    headCount: animals.length,
    totalUA: 0,
    uaPerHa: null,
    excludedHeadCount: 0,
  };

  return (
    <div className="space-y-5">
      <div>
        <Button
          variant="ghost"
          size="sm"
          onClick={onBack}
          className="mb-3 -ml-2 h-9 gap-1.5 text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> Voltar aos piquetes
        </Button>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-primary-light">
              <MapPin className="h-5 w-5 text-primary" />
            </div>
            <div className="min-w-0">
              <h1 className="font-[family-name:var(--font-display)] text-2xl font-extrabold leading-tight tracking-tight text-ink truncate">
                {paddock.name}
              </h1>
              <p className="mt-0.5 text-sm text-muted-foreground tabular-nums">
                {paddock.areaHectares != null ? `${paddock.areaHectares.toLocaleString('pt-BR')} ha` : 'Área não informada'}
                {paddock.forageType ? ` · ${paddock.forageType}` : ''} · {animals.length} cabeça
                {animals.length !== 1 ? 's' : ''}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" onClick={() => setEditOpen(true)}>
              <Pencil className="mr-1.5 h-4 w-4" /> Editar
            </Button>
            <Button
              variant="outline"
              onClick={handleDelete}
              disabled={isDeleting || animals.length > 0}
              title={animals.length > 0 ? 'Mova os animais antes de excluir' : undefined}
              className="text-destructive hover:text-destructive"
            >
              <Trash2 className="mr-1.5 h-4 w-4" /> Excluir
            </Button>
          </div>
        </div>
      </div>

      {paddock.notes && (
        <p className="rounded-lg bg-muted/40 border border-border px-4 py-3 text-sm text-muted-foreground">
          {paddock.notes}
        </p>
      )}

      {/* Bulk action bar */}
      <div className="flex flex-wrap items-center gap-2">
        <Button
          onClick={() => setMoveOpen(true)}
          disabled={selected.size === 0}
        >
          <ArrowRightLeft className="mr-1.5 h-4 w-4" />
          Mover {selected.size > 0 ? `(${selected.size})` : 'animais'}
        </Button>
        <Button
          variant="outline"
          onClick={() => setWeighOpen(true)}
          disabled={animals.length === 0}
        >
          <Weight className="mr-1.5 h-4 w-4" />
          Pesar todos ({animals.length})
        </Button>
      </div>

      {/* Animal list */}
      {animals.length === 0 ? (
        <EmptyState
          icon={Beef}
          title="Nenhum animal neste piquete"
          description="Mova animais de outro piquete para cá pela tela do Rebanho ou pelo botão Mover."
        />
      ) : (
        <div className="bg-card border border-border rounded-xl overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                <TableHead className="w-10 pl-4">
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-primary"
                    checked={selected.size === animals.length}
                    onChange={toggleAll}
                    aria-label="Selecionar todos"
                  />
                </TableHead>
                <TableHead className="text-[11px] uppercase tracking-wider font-bold text-muted-foreground">Brinco</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wider font-bold text-muted-foreground">Nome</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wider font-bold text-muted-foreground">Sexo</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wider font-bold text-muted-foreground">Raça</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {animals.map((a) => (
                <TableRow
                  key={a.earTag}
                  className={cn(
                    'border-b border-[#f3f8f5] last:border-b-0 cursor-pointer transition-colors hover:bg-[#f7fdf9]',
                    selected.has(a.earTag) && 'bg-primary-light/40',
                  )}
                  onClick={() => toggle(a.earTag)}
                >
                  <TableCell className="pl-4">
                    <input
                      type="checkbox"
                      className="h-4 w-4 accent-primary"
                      checked={selected.has(a.earTag)}
                      onChange={() => toggle(a.earTag)}
                      onClick={(e) => e.stopPropagation()}
                      aria-label={`Selecionar brinco ${a.earTag}`}
                    />
                  </TableCell>
                  <TableCell>
                    <span className="font-semibold text-primary tabular-nums text-sm">{a.earTag}</span>
                  </TableCell>
                  <TableCell>
                    {a.name ? (
                      <span className="font-medium text-sm">{a.name}</span>
                    ) : (
                      <span className="text-muted-foreground italic text-sm">Sem nome</span>
                    )}
                  </TableCell>
                  <TableCell><SexBadge sex={a.sex} /></TableCell>
                  <TableCell className="text-sm">{a.breed || '—'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <PaddockFormDialog
        isOpen={editOpen}
        onClose={() => setEditOpen(false)}
        paddock={asStats}
        onSaved={() => {
          fetchDetail();
          onChanged();
        }}
      />
      <MoveAnimalsDialog
        isOpen={moveOpen}
        onClose={() => setMoveOpen(false)}
        earTags={selectedTags}
        onMoved={() => {
          fetchDetail();
          onChanged();
        }}
      />
      <BulkWeighingModal
        isOpen={weighOpen}
        onClose={() => setWeighOpen(false)}
        onBulkAdded={() => setWeighOpen(false)}
        initialEarTags={allAnimalTags}
      />
    </div>
  );
}
