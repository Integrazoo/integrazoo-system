'use client';

import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Loader2, ArrowRightLeft } from 'lucide-react';
import { toast } from 'sonner';
import { PaddockSelect } from './paddock-select';
import { MOVEMENT_REASON_LABELS, type MovementReason } from '@/lib/models/movement';

interface MoveAnimalsDialogProps {
  isOpen: boolean;
  onClose: () => void;
  // Ear tags to move (already selected upstream).
  earTags: string[];
  // Pre-select / hide a paddock that animals are leaving (the current detail).
  onMoved: () => void;
}

const REASONS = Object.keys(MOVEMENT_REASON_LABELS) as MovementReason[];

export function MoveAnimalsDialog({ isOpen, onClose, earTags, onMoved }: MoveAnimalsDialogProps) {
  const [target, setTarget] = useState<string | null>(null);
  const [reason, setReason] = useState<MovementReason>('rotacao');
  const [observation, setObservation] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setTarget(null);
      setReason('rotacao');
      setObservation('');
    }
  }, [isOpen]);

  const handleSubmit = async () => {
    if (earTags.length === 0) {
      toast.error('Nenhum animal selecionado.');
      return;
    }
    setIsSaving(true);
    try {
      const res = await fetch('/api/bovinos/movimentacoes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          toPaddockId: target,
          earTags,
          reason,
          observation: observation || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Falha ao mover animais.');

      toast.success(
        target === null
          ? `${json.moved} animal(is) movido(s) para "Sem piquete".`
          : `${json.moved} animal(is) movido(s) com sucesso.`,
      );
      onMoved();
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao mover animais.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(o) => !o && !isSaving && onClose()}>
      <DialogContent className="sm:max-w-[440px]">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <ArrowRightLeft className="h-5 w-5 text-primary" />
            <DialogTitle>Mover animais</DialogTitle>
          </div>
          <DialogDescription>
            {earTags.length} animal{earTags.length !== 1 ? 'is' : ''} selecionado
            {earTags.length !== 1 ? 's' : ''}. Escolha o piquete de destino.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4 py-2">
          <div className="flex flex-col gap-2">
            <Label>Piquete de destino</Label>
            <PaddockSelect
              value={target}
              onChange={setTarget}
              includeNone
              placeholder="Selecione o destino"
              className="w-full"
            />
            <p className="text-xs text-muted-foreground">
              Selecione &quot;Sem piquete&quot; para retirar os animais de qualquer piquete.
            </p>
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="move-reason">Motivo</Label>
            <Select value={reason} onValueChange={(v) => setReason(v as MovementReason)}>
              <SelectTrigger id="move-reason" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {REASONS.map((r) => (
                  <SelectItem key={r} value={r}>
                    {MOVEMENT_REASON_LABELS[r]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="move-observation">Observação (opcional)</Label>
            <Textarea
              id="move-observation"
              value={observation}
              onChange={(e) => setObservation(e.target.value)}
              placeholder="Ex.: rotação de pasto programada"
            />
          </div>

          {/* Selected ear tags preview */}
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-muted-foreground">
              {earTags.length === 1 ? 'Brinco selecionado' : 'Brincos selecionados'}
            </span>
            <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto rounded-md border border-border bg-muted/30 p-2">
              {earTags.map((t) => (
                <span
                  key={t}
                  className="rounded-md border border-border bg-card px-2 py-0.5 text-xs font-semibold tabular-nums text-primary"
                >
                  {t}
                </span>
              ))}
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isSaving}>
            Cancelar
          </Button>
          <Button onClick={handleSubmit} disabled={isSaving || earTags.length === 0}>
            {isSaving ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Movendo…
              </>
            ) : (
              'Confirmar movimentação'
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
