'use client'

import { useState, useEffect, useCallback } from "react";
import { useRouter } from 'next/navigation';
import { Resolver, useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { bovineStatusEnum } from "@/lib/models/bovine"

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Check, ChevronsUpDown, Loader2, CalendarIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Bovine } from "@/lib/models/bovine";
import { toast } from "sonner";
import { Calendar } from "@/components/ui/calendar";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { CreateDisposal, createDisposalSchema, disposalReasonEnum } from "@/lib/models/disposal";



type CreateDisposalForm = z.infer<typeof createDisposalSchema>;

interface AddDisposalModalProps {
  isOpen: boolean;
  onClose: () => void;
  onDisposalAdded: (updatedBovine?: any) => void;
}

export function AddDisposalModal({ isOpen, onClose, onDisposalAdded }: AddDisposalModalProps) {
  const router = useRouter();
  const [bovineSearch, setBovineSearch] = useState("");
  const [foundBovines, setFoundBovines] = useState<Bovine[]>([]);
  const [selectedBovine, setSelectedBovine] = useState<Bovine | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isPopoverOpen, setIsPopoverOpen] = useState(false);
  const [isSearching, setIsSearching] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
    reset,
  } = useForm<CreateDisposalForm>({
    resolver: zodResolver(createDisposalSchema) as Resolver<CreateDisposal>,
    defaultValues: {
      date: new Date(),
      reason: undefined,
      observation: "",
      bovineEarTag: "",
      salePrice: undefined,
      buyer: "",
      saleWeightKg: undefined,
    },
  });

  const date = watch("date");
  const reason = watch("reason");

  const fetchBovines = useCallback(async (searchQuery: string) => {
    setIsSearching(true);
    try {
      const url = searchQuery
        ? `/api/bovinos?search=${searchQuery}&limit=5`
        : `/api/bovinos?limit=5`;
      const response = await fetch(url);
      const data = await response.json();
      setFoundBovines(data.data || []);
    } catch (err) {
      console.error("Erro ao buscar bovinos:", err);
      toast.error("Não foi possível carregar os animais.");
      setFoundBovines([]);
    } finally {
      setIsSearching(false);
    }
  }, []);

  useEffect(() => {
    if (!isPopoverOpen) {
      setFoundBovines([]);
      return;
    }

    if (bovineSearch.length === 0) {
      fetchBovines("");
      return;
    }

    const timer = setTimeout(() => {
      fetchBovines(bovineSearch);
    }, 500);

    return () => clearTimeout(timer);
  }, [bovineSearch, isPopoverOpen, fetchBovines]);


  const onSubmit = async (data: CreateDisposalForm) => {
    setIsSaving(true);

    try {
      const response = await fetch('/api/bovinos/saidas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bovineEarTag: data.bovineEarTag,
          reason: data.reason,
          observation: data.observation,
          date: data.date,
          // Financial fields only meaningful for a sale; sent regardless (API
          // accepts them as optional/nullable). Empty -> null.
          salePrice: data.reason === 'venda' ? (data.salePrice ?? null) : null,
          buyer: data.reason === 'venda' ? (data.buyer || null) : null,
          saleWeightKg: data.reason === 'venda' ? (data.saleWeightKg ?? null) : null,
        }),
      });

      const respJson = await response.json();
      if (!response.ok) {
        throw new Error(respJson.error || 'Falha ao registrar descarte.');
      }

      toast.success("Descarte registrado com sucesso!");
      // call parent with updated bovine if available
      onDisposalAdded?.(respJson.updatedBovine);
      // dispatch a global event so other pages can react (e.g., rebanho)
      try {
        window.dispatchEvent(new CustomEvent('disposal:created', { detail: { updatedBovine: respJson.updatedBovine } }));
      } catch (err) {
        // ignore in non-browser environments
      }
      handleClose();
      // refresh server-side data and caches
      router.refresh();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleClose = () => {
    reset();
    setSelectedBovine(null);
    setIsPopoverOpen(false);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Registrar Descarte de Animal</DialogTitle>
          <DialogDescription>
            Preencha os dados abaixo para registrar o descarte de um bovino.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <div className="flex flex-col gap-2">
              <Label className="text-right">Animal</Label>
              <Popover open={isPopoverOpen} onOpenChange={setIsPopoverOpen}>
                <PopoverTrigger asChild className="col-span-3">
                  <Button variant="outline" className="w-full justify-between">
                    {selectedBovine
                      ? `${selectedBovine.earTag} - ${selectedBovine.name || 'Sem nome'}`
                      : "Selecione ou busque um animal..."}
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[300px] p-0">
                  <Command>
                    <CommandInput
                      placeholder="Buscar por brinco ou nome..."
                      value={bovineSearch}
                      onValueChange={setBovineSearch}
                    />
                    <CommandList>
                      {isSearching && (
                        <div className="flex justify-center py-2">
                          <Loader2 className="h-4 w-4 animate-spin" />
                        </div>
                      )}
                      {!isSearching && foundBovines.length === 0 && (
                        <CommandEmpty>Nenhum animal encontrado.</CommandEmpty>
                      )}
                      <CommandGroup>
                        {foundBovines.map((bovine) => (
                          <CommandItem
                            key={bovine.earTag}
                            value={`${bovine.earTag} ${bovine.name}`}
                            onSelect={() => {
                              setSelectedBovine(bovine);
                              setValue("bovineEarTag", bovine.earTag);
                              setIsPopoverOpen(false);
                            }}
                          >
                            <Check
                              className={cn(
                                "mr-2 h-4 w-4",
                                selectedBovine?.earTag === bovine.earTag
                                  ? "opacity-100"
                                  : "opacity-0"
                              )}
                            />
                            {bovine.earTag} - {bovine.name || 'Sem nome'}
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
            </div>
            {/* Espaço fixo para erro */}
            <div className="h-[18px] text-center text-sm text-red-500">
              {errors.bovineEarTag?.message}
            </div>
          </div>

          <div>
            <div className="flex flex-col gap-2">
              <Label className="text-right">Motivo</Label>
              <Select onValueChange={(v) => setValue("reason", v as z.infer<typeof disposalReasonEnum>)} value={reason}>
                <SelectTrigger className="col-span-3 w-full">
                  <SelectValue placeholder="Selecione o motivo" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="morte">Morte</SelectItem>
                  <SelectItem value="venda">Venda</SelectItem>
                  <SelectItem value="finalizado">Finalizado</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="h-[18px] text-center text-sm text-red-500">
              {errors.reason?.message}
            </div>
          </div>

          {/* 💰 Campos financeiros — apenas para venda */}
          {reason === 'venda' && (
            <div className="grid grid-cols-2 gap-3 rounded-lg border border-[#dff6ea] bg-[#f7fcf9] p-3">
              <div className="flex flex-col gap-1.5">
                <Label className="text-xs font-semibold">Preço de venda (R$)</Label>
                <div className="relative">
                  <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-muted-foreground pointer-events-none">R$</span>
                  <Input
                    type="number"
                    inputMode="decimal"
                    step="0.01"
                    min="0"
                    placeholder="Ex: 4500,00"
                    className="pl-8"
                    {...register("salePrice")}
                  />
                </div>
                <div className="h-[14px] text-xs text-red-500">{errors.salePrice?.message}</div>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label className="text-xs font-semibold">Peso na venda (kg)</Label>
                <div className="relative">
                  <Input
                    type="number"
                    inputMode="numeric"
                    min="0"
                    placeholder="Ex: 480"
                    className="pr-8"
                    {...register("saleWeightKg")}
                  />
                  <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-muted-foreground pointer-events-none">kg</span>
                </div>
                <div className="h-[14px] text-xs text-red-500">{errors.saleWeightKg?.message}</div>
              </div>
              <div className="col-span-2 flex flex-col gap-1.5">
                <Label className="text-xs font-semibold">Comprador</Label>
                <Input placeholder="Nome do comprador" {...register("buyer")} />
                <div className="h-[14px] text-xs text-red-500">{errors.buyer?.message}</div>
              </div>
            </div>
          )}

          {/* 📝 Descrição */}
          <div className="flex flex-col gap-2">
            <Label className="text-right mt-2">Descrição</Label>
            <Textarea
              {...register("observation")}
              placeholder="Detalhe o motivo do descarte..."
              className="col-span-3"
            />
          </div>

          {/* 📅 Data */}
          <div className="flex flex-col gap-2">
            <Label className="text-right">Data</Label>
            <Popover>
              <PopoverTrigger asChild className="col-span-3">
                <Button
                  variant="outline"
                  className={cn(
                    "w-full justify-start text-left font-normal",
                    !date && "text-muted-foreground"
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {date
                    ? format(date, "dd/MM/yyyy", { locale: ptBR })
                    : "Selecione a data"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={date}
                  onSelect={(d) => d && setValue("date", d)}
                  captionLayout="dropdown"
                  fromYear={new Date().getFullYear() - 10}
                  toYear={new Date().getFullYear()}
                  locale={ptBR}
                />
              </PopoverContent>
            </Popover>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={handleClose}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isSaving}>
              {isSaving ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Salvando...
                </>
              ) : (
                "Registrar Descarte"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
