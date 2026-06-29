'use client';

import { useEffect, useState, useCallback } from 'react';
import { Button } from '@/components/ui/button';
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
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import type { Bovine } from '@/lib/models/bovine';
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
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button variant="outline" size="icon" onClick={onBack} aria-label="Voltar">
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#e4f5ec]">
              <MapPin className="h-5 w-5 text-[#008754]" />
            </div>
            <div>
              <h2 className="text-xl font-extrabold text-[#1e3129] leading-tight">{paddock.name}</h2>
              <p className="text-sm text-muted-foreground">
                {paddock.areaHectares != null ? `${paddock.areaHectares.toLocaleString('pt-BR')} ha` : 'Área não informada'}
                {paddock.forageType ? ` · ${paddock.forageType}` : ''} · {animals.length} cabeça
                {animals.length !== 1 ? 's' : ''}
              </p>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setEditOpen(true)}>
            <Pencil className="mr-1.5 h-4 w-4" /> Editar
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleDelete}
            disabled={isDeleting || animals.length > 0}
            title={animals.length > 0 ? 'Mova os animais antes de excluir' : undefined}
            className="text-destructive hover:text-destructive"
          >
            <Trash2 className="mr-1.5 h-4 w-4" /> Excluir
          </Button>
        </div>
      </div>

      {paddock.notes && (
        <p className="rounded-lg bg-[#fafcfb] border border-[#f0f5f2] px-4 py-3 text-sm text-muted-foreground">
          {paddock.notes}
        </p>
      )}

      {/* Bulk action bar */}
      <div className="flex flex-wrap items-center gap-2">
        <Button
          size="sm"
          onClick={() => setMoveOpen(true)}
          disabled={selected.size === 0}
          className="bg-[#008754] hover:bg-[#006e43]"
        >
          <ArrowRightLeft className="mr-1.5 h-4 w-4" />
          Mover {selected.size > 0 ? `(${selected.size})` : 'animais'}
        </Button>
        <Button
          size="sm"
          variant="secondary"
          onClick={() => setWeighOpen(true)}
          disabled={animals.length === 0}
        >
          <Weight className="mr-1.5 h-4 w-4" />
          Pesar todos ({animals.length})
        </Button>
      </div>

      {/* Animal list */}
      <div className="bg-white border-[1.5px] border-border rounded-xl overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-[#fafcfb]">
              <TableHead className="w-10 pl-4">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-[#008754]"
                  checked={animals.length > 0 && selected.size === animals.length}
                  onChange={toggleAll}
                  aria-label="Selecionar todos"
                  disabled={animals.length === 0}
                />
              </TableHead>
              <TableHead className="text-[10px] uppercase tracking-wider font-bold text-[#6b857c]">Brinco</TableHead>
              <TableHead className="text-[10px] uppercase tracking-wider font-bold text-[#6b857c]">Nome</TableHead>
              <TableHead className="text-[10px] uppercase tracking-wider font-bold text-[#6b857c]">Sexo</TableHead>
              <TableHead className="text-[10px] uppercase tracking-wider font-bold text-[#6b857c]">Raça</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {animals.length > 0 ? (
              animals.map((a) => (
                <TableRow
                  key={a.earTag}
                  className={cn(
                    'border-b border-[#f3f8f5] last:border-b-0 cursor-pointer hover:bg-[#f7fdf9]',
                    selected.has(a.earTag) && 'bg-[#f0faf4]',
                  )}
                  onClick={() => toggle(a.earTag)}
                >
                  <TableCell className="pl-4">
                    <input
                      type="checkbox"
                      className="h-4 w-4 accent-[#008754]"
                      checked={selected.has(a.earTag)}
                      onChange={() => toggle(a.earTag)}
                      onClick={(e) => e.stopPropagation()}
                      aria-label={`Selecionar ${a.earTag}`}
                    />
                  </TableCell>
                  <TableCell>
                    <span className="font-mono font-semibold text-[#008754] text-[13.5px]">#{a.earTag}</span>
                  </TableCell>
                  <TableCell>
                    {a.name ? (
                      <span className="font-medium text-sm">{a.name}</span>
                    ) : (
                      <span className="text-muted-foreground/40 italic text-sm">Sem nome</span>
                    )}
                  </TableCell>
                  <TableCell className="text-sm capitalize">{a.sex}</TableCell>
                  <TableCell className="text-sm">{a.breed || '—'}</TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={5} className="h-32 text-center text-muted-foreground">
                  Nenhum animal neste piquete.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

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
