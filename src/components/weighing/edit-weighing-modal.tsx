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
import { CalendarIcon, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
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

      toast.success('Pesagem atualizada com sucesso!');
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
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Editar Pesagem</DialogTitle>
          <DialogDescription>Atualize o peso ou a data da pesagem.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label className="text-right">Peso (KG)</Label>
              <Input className="col-span-3" type="number" value={weight} onChange={(e) => setWeight(e.target.value)} />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label className="text-right">Data</Label>
              <Popover>
                <PopoverTrigger asChild className="col-span-3">
                  <Button variant="outline" className={cn("w-full justify-start text-left font-normal", !date && "text-muted-foreground") }>
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {date ? format(date, 'dd/MM/yyyy', { locale: ptBR }) : 'Selecione a data'}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar mode="single" selected={date || undefined} onSelect={(d) => d && setDate(d)} captionLayout="dropdown" locale={ptBR} />
                </PopoverContent>
              </Popover>
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
            <Button type="submit" disabled={isSaving}>{isSaving ? 'Salvando...' : 'Salvar'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
