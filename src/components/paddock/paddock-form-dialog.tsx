'use client';

import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { paddockFormSchema, type PaddockForm, type PaddockWithStats } from '@/lib/models/paddock';

interface PaddockFormDialogProps {
  isOpen: boolean;
  onClose: () => void;
  // When provided, the dialog edits this paddock; otherwise it creates.
  paddock?: PaddockWithStats | null;
  onSaved: () => void;
}

export function PaddockFormDialog({ isOpen, onClose, paddock, onSaved }: PaddockFormDialogProps) {
  const isEdit = !!paddock;

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<PaddockForm>({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(paddockFormSchema) as any,
    defaultValues: {
      name: '',
      areaHectares: undefined,
      forageType: '',
      notes: '',
      active: true,
    },
  });

  useEffect(() => {
    if (isOpen) {
      reset({
        name: paddock?.name ?? '',
        areaHectares: paddock?.areaHectares ?? undefined,
        forageType: paddock?.forageType ?? '',
        notes: paddock?.notes ?? '',
        active: paddock?.active ?? true,
      });
    }
  }, [isOpen, paddock, reset]);

  const onSubmit = async (data: PaddockForm) => {
    try {
      const url = isEdit ? `/api/bovinos/piquetes/${paddock!.id}` : '/api/bovinos/piquetes';
      const method = isEdit ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: data.name,
          areaHectares: data.areaHectares ?? null,
          forageType: data.forageType || null,
          notes: data.notes || null,
          active: data.active,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Falha ao salvar piquete.');
      toast.success(isEdit ? 'Piquete atualizado.' : 'Piquete criado.');
      onSaved();
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao salvar piquete.');
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(o) => !o && !isSubmitting && onClose()}>
      <DialogContent className="sm:max-w-[440px]">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Editar piquete' : 'Novo piquete'}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? 'Atualize as informações do piquete.'
              : 'Cadastre um novo piquete / pasto.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="paddock-name">Nome <span className="text-primary">*</span></Label>
            <Input id="paddock-name" placeholder="Ex.: Piquete Sede" {...register('name')} />
            <div className="h-[16px] text-xs text-destructive">{errors.name?.message}</div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-2">
              <Label htmlFor="paddock-area">Área (ha)</Label>
              <Input
                id="paddock-area"
                type="number"
                step="0.01"
                min="0"
                inputMode="decimal"
                placeholder="Ex.: 12,5"
                {...register('areaHectares', {
                  setValueAs: (v) => (v === '' || v == null ? null : Number(v)),
                })}
              />
              <div className="h-[16px] text-xs text-destructive">{errors.areaHectares?.message}</div>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="paddock-forage">Forrageira</Label>
              <Input id="paddock-forage" placeholder="Ex.: Brachiaria" {...register('forageType')} />
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="paddock-notes">Observações</Label>
            <Textarea id="paddock-notes" placeholder="Ex.: pasto reformado em 2025, próximo ao curral…" {...register('notes')} />
          </div>

          <label className="flex items-center gap-2.5 text-sm">
            <input type="checkbox" {...register('active')} className="h-4 w-4 accent-primary" />
            Piquete ativo
          </label>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Salvando…
                </>
              ) : isEdit ? (
                'Salvar alterações'
              ) : (
                'Criar piquete'
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
