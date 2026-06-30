"use client"
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { CalendarIcon, Loader2, Scale } from "lucide-react";
import { cn } from "@/lib/utils";
import { EarTag } from "@/components/landing/marks";
import { Weighing } from "@/lib/models/wheaning";
import { toast } from "sonner";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

interface EditWeighingModalProps {
  isOpen: boolean;
  onClose: () => void;
  weighing: Weighing | null;
  onWeighingUpdated?: () => void;
}

export function EditWeighingModal({ isOpen, onClose, weighing, onWeighingUpdated }: EditWeighingModalProps) {
  const [weight, setWeight] = useState<string>("");
  const [date, setDate] = useState<Date | null>(new Date());
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!weighing) {
      setWeight("");
      setDate(new Date());
      return;
    }
    setWeight(String(weighing.weightKG));
    setDate(new Date(weighing.date));
  }, [weighing]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!weighing) return;
    setIsSaving(true);
    try {
      const body: any = {};
      if (weight) body.weightKG = parseInt(weight, 10);
      if (date) body.date = date;

      const response = await fetch(`/api/bovinos/pesagens?id=${weighing.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const resp = await response.json();
      if (!response.ok) {
        throw new Error(resp.error || 'Falha ao atualizar a pesagem');
      }

      toast.success('Pesagem atualizada', {
        description: weighing.bovineEarTag
          ? `Brinco ${weighing.bovineEarTag}${weight ? ` · ${parseInt(weight, 10)} kg` : ''}`
          : undefined,
      });
      onWeighingUpdated?.();
      onClose();
    } catch (err: any) {
      toast.error(err.message || 'Erro ao atualizar pesagem');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[440px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Scale className="h-5 w-5 text-primary" />
            Editar pesagem
          </DialogTitle>
          <DialogDescription>Atualize o peso ou a data desta pesagem.</DialogDescription>
        </DialogHeader>

        {/* Animal em foco */}
        {weighing?.bovineEarTag && (
          <div className="flex items-center gap-3 rounded-lg border border-primary/30 bg-primary-light px-3 py-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-card text-primary">
              <EarTag style={{ width: 18, height: 18 }} />
            </span>
            <div className="min-w-0">
              <span className="block text-xs font-medium text-primary-dark">Brinco</span>
              <span className="block text-base font-bold tabular-nums leading-tight text-ink">
                {weighing.bovineEarTag}
              </span>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5 pt-1">
          <div className="space-y-1.5">
            <Label htmlFor="edit-weight" className="text-sm font-semibold">Peso (kg)</Label>
            <div className="relative">
              <Input
                id="edit-weight"
                type="number"
                inputMode="numeric"
                placeholder="Ex.: 412"
                className="h-11 pr-10 text-base tabular-nums"
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
              />
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-muted-foreground">
                kg
              </span>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="edit-date" className="text-sm font-semibold">Data</Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button id="edit-date" variant="outline" className={cn("h-11 w-full justify-start text-left font-normal", !date && "text-muted-foreground") }>
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {date ? format(date, 'dd/MM/yyyy', { locale: ptBR }) : 'Selecione a data'}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar mode="single" selected={date || undefined} onSelect={(d) => d && setDate(d)} captionLayout="dropdown" locale={ptBR} />
              </PopoverContent>
            </Popover>
          </div>
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" size="lg" onClick={onClose}>Cancelar</Button>
            <Button type="submit" size="lg" disabled={isSaving}>
              {isSaving ? (
                <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Salvando…</>
              ) : (
                'Salvar pesagem'
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
