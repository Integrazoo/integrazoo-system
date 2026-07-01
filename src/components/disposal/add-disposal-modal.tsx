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
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Check, ChevronsUpDown, Loader2, CalendarIcon, LogOut, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Bovine } from "@/lib/models/bovine";
import { EarTag } from "@/components/landing/marks";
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
  const [withdrawalPrompt, setWithdrawalPrompt] = useState<{
    formData: CreateDisposalForm;
    withdrawalEndDate: string;
    daysRemaining: number;
    productName: string | null;
  } | null>(null);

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


  const submit = async (data: CreateDisposalForm, acknowledge = false) => {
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
          // When set, tells the API to bypass the withdrawal-period guard.
          acknowledgeWithdrawal: acknowledge,
        }),
      });

      const respJson = await response.json();
      // Animal still inside a withdrawal period — surface a confirmation
      // prompt instead of failing, letting the user override deliberately.
      if (response.status === 409 && respJson.code === 'WITHDRAWAL_ACTIVE') {
        setWithdrawalPrompt({
          formData: data,
          withdrawalEndDate: respJson.withdrawal.withdrawalEndDate,
          daysRemaining: respJson.withdrawal.daysRemaining,
          productName: respJson.withdrawal.productName,
        });
        setIsSaving(false);
        return;
      }
      if (!response.ok) {
        throw new Error(respJson.error || 'Falha ao registrar descarte.');
      }

      const REASON_LABELS: Record<string, string> = { venda: 'Venda', morte: 'Morte', finalizado: 'Finalizado' };
      toast.success("Saída registrada", {
        description: `Brinco ${data.bovineEarTag} · ${REASON_LABELS[data.reason] ?? data.reason}`,
      });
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

  const onSubmit = (data: CreateDisposalForm) => submit(data, false);

  const handleClose = () => {
    reset();
    setSelectedBovine(null);
    setIsPopoverOpen(false);
    setWithdrawalPrompt(null);
    onClose();
  };

  return (
    <>
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[440px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <LogOut className="h-5 w-5 text-secondary" />
            Registrar saída
          </DialogTitle>
          <DialogDescription>
            Registre a saída de um animal por venda, morte ou descarte.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5 pt-1">
          {/* Animal */}
          <div className="space-y-1.5">
            <Label className="text-sm font-semibold">Animal <span className="text-destructive">*</span></Label>
            {selectedBovine ? (
              <div className="flex items-center gap-3 rounded-lg border border-primary/30 bg-primary-light px-3 py-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-card text-primary">
                  <EarTag style={{ width: 18, height: 18 }} />
                </span>
                <div className="min-w-0 flex-1">
                  <span className="block text-base font-bold tabular-nums leading-tight text-ink">{selectedBovine.earTag}</span>
                  {selectedBovine.name && (
                    <span className="block truncate text-sm text-primary-dark">{selectedBovine.name}</span>
                  )}
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  className="shrink-0 text-primary-dark hover:bg-card/60"
                  onClick={() => { setSelectedBovine(null); setValue("bovineEarTag", ""); }}
                  aria-label="Trocar animal selecionado"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ) : (
              <Popover open={isPopoverOpen} onOpenChange={setIsPopoverOpen}>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="h-11 w-full justify-between font-normal text-muted-foreground">
                    Buscar por brinco ou nome…
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
                  <Command>
                    <CommandInput
                      placeholder="Ex.: 5123 ou Mimosa"
                      value={bovineSearch}
                      onValueChange={setBovineSearch}
                    />
                    <CommandList>
                      {isSearching && (
                        <div className="flex justify-center py-3">
                          <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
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
                                "opacity-0"
                              )}
                            />
                            <span className="font-semibold tabular-nums">{bovine.earTag}</span>
                            {bovine.name && <span className="ml-2 text-muted-foreground">{bovine.name}</span>}
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
            )}
            {errors.bovineEarTag?.message && (
              <p className="text-sm text-destructive" role="alert">{errors.bovineEarTag.message}</p>
            )}
          </div>

          {/* Motivo */}
          <div className="space-y-1.5">
            <Label className="text-sm font-semibold">Motivo <span className="text-destructive">*</span></Label>
            <Select onValueChange={(v) => setValue("reason", v as z.infer<typeof disposalReasonEnum>)} value={reason}>
              <SelectTrigger className="h-11 w-full">
                <SelectValue placeholder="Selecione o motivo" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="venda">Venda</SelectItem>
                <SelectItem value="morte">Morte</SelectItem>
                <SelectItem value="finalizado">Finalizado</SelectItem>
              </SelectContent>
            </Select>
            {errors.reason?.message && (
              <p className="text-sm text-destructive" role="alert">{errors.reason.message}</p>
            )}
          </div>

          {/* Campos financeiros — apenas para venda */}
          {reason === 'venda' && (
            <div className="grid grid-cols-2 gap-3 rounded-lg border border-[#b3e6ce] bg-primary-light/50 p-3">
              <div className="flex flex-col gap-1.5">
                <Label className="text-sm font-semibold">Preço de venda (R$)</Label>
                <div className="relative">
                  <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-muted-foreground pointer-events-none">R$</span>
                  <Input
                    type="number"
                    inputMode="decimal"
                    step="0.01"
                    min="0"
                    placeholder="Ex.: 4500,00"
                    className="h-11 pl-8 tabular-nums"
                    {...register("salePrice")}
                  />
                </div>
                {errors.salePrice?.message && <p className="text-xs text-destructive">{errors.salePrice.message}</p>}
              </div>
              <div className="flex flex-col gap-1.5">
                <Label className="text-sm font-semibold">Peso na venda (kg)</Label>
                <div className="relative">
                  <Input
                    type="number"
                    inputMode="numeric"
                    min="0"
                    placeholder="Ex.: 480"
                    className="h-11 pr-8 tabular-nums"
                    {...register("saleWeightKg")}
                  />
                  <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-muted-foreground pointer-events-none">kg</span>
                </div>
                {errors.saleWeightKg?.message && <p className="text-xs text-destructive">{errors.saleWeightKg.message}</p>}
              </div>
              <div className="col-span-2 flex flex-col gap-1.5">
                <Label className="text-sm font-semibold">Comprador</Label>
                <Input className="h-11" placeholder="Ex.: Fazenda Boa Vista" {...register("buyer")} />
                {errors.buyer?.message && <p className="text-xs text-destructive">{errors.buyer.message}</p>}
              </div>
            </div>
          )}

          {/* Data */}
          <div className="space-y-1.5">
            <Label className="text-sm font-semibold">Data</Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    "h-11 w-full justify-start text-left font-normal",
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

          {/* Descrição */}
          <div className="space-y-1.5">
            <Label className="text-sm font-semibold">
              Descrição <span className="text-xs text-muted-foreground font-normal">(opcional)</span>
            </Label>
            <Textarea
              {...register("observation")}
              placeholder="Detalhe o motivo da saída…"
              className="resize-none"
              rows={3}
            />
          </div>

          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" size="lg" onClick={handleClose}>
              Cancelar
            </Button>
            <Button type="submit" size="lg" variant="secondary" disabled={isSaving}>
              {isSaving ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Salvando…
                </>
              ) : (
                "Registrar saída"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>

    {/* Withdrawal-period (carência) confirmation — shown when the API rejects
        a sale/finalization because the animal is still under withdrawal. */}
    <AlertDialog open={!!withdrawalPrompt} onOpenChange={(o) => { if (!o) setWithdrawalPrompt(null); }}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Animal em período de carência</AlertDialogTitle>
          <AlertDialogDescription>
            {withdrawalPrompt && (
              <>
                Este animal está em carência até{' '}
                {format(new Date(withdrawalPrompt.withdrawalEndDate + 'T00:00:00'), 'dd/MM/yyyy', { locale: ptBR })}{' '}
                ({withdrawalPrompt.daysRemaining} dia(s) restante(s))
                {withdrawalPrompt.productName ? ` — produto: ${withdrawalPrompt.productName}` : ''}.
                {' '}Vender ou finalizar agora pode violar o período de carência exigido. Deseja registrar a saída mesmo assim?
              </>
            )}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={() => setWithdrawalPrompt(null)}>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            onClick={() => {
              const d = withdrawalPrompt!.formData;
              setWithdrawalPrompt(null);
              submit(d, true);
            }}
          >
            Registrar mesmo assim
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
    </>
  );
}
