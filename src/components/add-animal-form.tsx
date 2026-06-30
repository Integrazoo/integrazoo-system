"use client";

import { useEffect, useState, useCallback } from "react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
    CalendarIcon, ArrowLeft, ArrowRight,
    User, Dna, Baby, Check, Loader2,
    Tag, Pencil, Activity, GitBranch, Heart, Info,
    Mars, Venus, Save, DollarSign,
} from "lucide-react";
import { UseFormReturn } from "react-hook-form";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Stepper, type StepperStep } from "@/components/ui/stepper";
import { SexPicker } from "@/components/ui/sex-picker";
import { SectionHead } from "@/components/ui/section-head";
import { SummaryChip } from "@/components/ui/summary-chip";
import { BovineForm } from "@/lib/models/bovine";
import { BovineParentPicker, type ParentAnimal } from "@/components/ui/bovine-parent-picker";
import { PaddockSelect } from "@/components/paddock/paddock-select";

type FieldName = keyof BovineForm;

interface AddAnimalFormProps {
    onSubmit: (data: BovineForm) => Promise<void>;
    isSubmitting: boolean;
    form: UseFormReturn<BovineForm>;
    resetSteps: boolean;
    setResetSteps: (reset: boolean) => void;
}

const STEPS: StepperStep[] = [
    { id: 1, label: "Identificação", sub: "Brinco, nome, sexo", icon: User },
    { id: 2, label: "Genealogia",    sub: "Raça e parentesco",  icon: Dna  },
    { id: 3, label: "Nascimento",    sub: "Data e peso",        icon: Baby },
];

// Field label applied to every FormLabel in this form. Plain, legible Inter
// semibold (no tiny tracked-uppercase eyebrows) so labels read fast in the field.
const FL = "text-sm font-semibold text-ink";

export function AddAnimalForm({ onSubmit, isSubmitting, form, resetSteps, setResetSteps }: AddAnimalFormProps) {
    const [step, setStep] = useState(1);
    const [isCheckingEarTag, setIsCheckingEarTag] = useState(false);
    const [earTagStatus, setEarTagStatus] = useState<{ message: string; available: boolean | null }>({
        message: "",
        available: null,
    });

    const [linkedFather, setLinkedFather] = useState<ParentAnimal | null>(null);
    const [linkedMother, setLinkedMother] = useState<ParentAnimal | null>(null);

    const handleSelectFather = (animal: ParentAnimal) => {
        setLinkedFather(animal);
        form.setValue("fatherEarTag", animal.earTag);
        form.setValue("fatherName", animal.name ?? "");
        form.setValue("fatherBreed", animal.breed ?? "");
    };
    const handleClearFather = () => {
        setLinkedFather(null);
        form.setValue("fatherEarTag", "");
        form.setValue("fatherName", "");
        form.setValue("fatherBreed", "");
    };
    const handleSelectMother = (animal: ParentAnimal) => {
        setLinkedMother(animal);
        form.setValue("motherEarTag", animal.earTag);
        form.setValue("motherName", animal.name ?? "");
        form.setValue("motherBreed", animal.breed ?? "");
    };
    const handleClearMother = () => {
        setLinkedMother(null);
        form.setValue("motherEarTag", "");
        form.setValue("motherName", "");
        form.setValue("motherBreed", "");
    };

    const earTagValue  = form.watch("earTag");
    const watchedValues = form.watch();

    useEffect(() => {
        if (resetSteps) {
            setStep(1);
            setLinkedFather(null);
            setLinkedMother(null);
            setResetSteps(false);
        }
    }, [resetSteps, setResetSteps]);

    const checkEarTagAvailability = useCallback(async (tag: string) => {
        setIsCheckingEarTag(true);
        setEarTagStatus({ message: "Verificando...", available: null });
        try {
            const response = await fetch(`/api/bovinos/verificar-brinco/${tag}`);
            const data = await response.json();
            if (data.disponivel) {
                setEarTagStatus({ message: "Brinco disponível!", available: true });
                form.clearErrors("earTag");
            } else {
                setEarTagStatus({ message: "Este brinco já está em uso.", available: false });
                form.setError("earTag", { type: "manual", message: "Este brinco já está em uso." });
            }
        } catch {
            setEarTagStatus({ message: "Erro ao verificar brinco.", available: null });
        } finally {
            setIsCheckingEarTag(false);
        }
    }, [form]);

    useEffect(() => {
        setEarTagStatus({ message: "", available: null });
        form.clearErrors("earTag");
        if (!earTagValue || earTagValue.length < 1) return;
        const handler = setTimeout(() => { checkEarTagAvailability(earTagValue); }, 800);
        return () => clearTimeout(handler);
    }, [earTagValue, checkEarTagAvailability, form]);

    const handleNext = useCallback(async () => {
        let fieldsToValidate: FieldName[] = [];
        if (step === 1) fieldsToValidate = ["earTag", "sex"];
        if (step === 2) fieldsToValidate = ["breed"];
        const isValid = await form.trigger(fieldsToValidate);
        if (isValid) setStep(prev => prev + 1);
    }, [step, form]);

    const handleBack = () => setStep(prev => prev - 1);

    const submitDisabled = isSubmitting || isCheckingEarTag || earTagStatus.available === false;

    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)}>
                <div className="w-full bg-card border border-border rounded-xl overflow-hidden">

                    {/* ── Card header ────────────────────────────── */}
                    <div className="px-7 pt-[18px] pb-[18px] border-b border-border bg-muted/40">
                        <Stepper steps={STEPS} current={step} />
                    </div>

                    {/* ── Form body ──────────────────────────────── */}
                    <div className="px-7 py-6 min-h-[350px]">

                        {/* Step 1 — Identificação */}
                        {step === 1 && (
                            <div className="flex flex-col gap-0">
                                <SectionHead icon={User} title="Identificação" sub="Dados obrigatórios para registrar o animal" />
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-x-6 gap-y-4 mb-5">
                                    <FormField control={form.control} name="earTag" render={({ field }) => (
                                        <FormItem>
                                            <FormLabel className={FL}>Nº do brinco <span className="text-destructive">*</span></FormLabel>
                                            <FormControl>
                                                <Input
                                                    placeholder="Ex.: 5123"
                                                    inputMode="numeric"
                                                    autoComplete="off"
                                                    {...field}
                                                    className="font-mono tracking-[.04em] tabular-nums"
                                                />
                                            </FormControl>
                                            <div className="min-h-[1.25rem]">
                                                {isCheckingEarTag ? (
                                                    <p className="text-sm text-muted-foreground flex items-center">
                                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Verificando…
                                                    </p>
                                                ) : earTagStatus.available === true ? (
                                                    <p className="text-sm font-medium text-primary flex items-center">
                                                        <Check className="mr-1.5 h-4 w-4" /> Brinco disponível
                                                    </p>
                                                ) : (
                                                    <FormMessage />
                                                )}
                                            </div>
                                        </FormItem>
                                    )} />
                                    <FormField control={form.control} name="name" render={({ field }) => (
                                        <FormItem>
                                            <FormLabel className={FL}>Nome <span className="text-xs font-normal text-muted-foreground">(opcional)</span></FormLabel>
                                            <FormControl><Input placeholder="Ex.: Mimosa" {...field} /></FormControl>
                                            <div className="min-h-[1.25rem]"><FormMessage /></div>
                                        </FormItem>
                                    )} />
                                    <FormField control={form.control} name="sex" render={({ field }) => (
                                        <FormItem>
                                            <FormLabel className={FL}>Sexo <span className="text-destructive">*</span></FormLabel>
                                            <SexPicker value={field.value ?? ""} onChange={field.onChange} />
                                            <div className="min-h-[1.25rem]"><FormMessage /></div>
                                        </FormItem>
                                    )} />
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-x-6 gap-y-4 mb-5">
                                    <FormField control={form.control} name="status" render={({ field }) => (
                                        <FormItem>
                                            <FormLabel className={FL}>Status</FormLabel>
                                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                                                <FormControl className="w-full">
                                                    <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                                                </FormControl>
                                                <SelectContent>
                                                    <SelectItem value="ativo">Ativo</SelectItem>
                                                    <SelectItem value="vendido">Vendido</SelectItem>
                                                    <SelectItem value="finalizado">Finalizado</SelectItem>
                                                    <SelectItem value="morto">Morto</SelectItem>
                                                </SelectContent>
                                            </Select>
                                            <div className="min-h-[1.25rem]"><FormMessage /></div>
                                        </FormItem>
                                    )} />
                                    <FormField control={form.control} name="breeding" render={({ field }) => (
                                        <FormItem>
                                            <FormLabel className={FL}>Reprodução</FormLabel>
                                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                                                <FormControl className="w-full">
                                                    <SelectTrigger><SelectValue placeholder="Selecione a aptidão" /></SelectTrigger>
                                                </FormControl>
                                                <SelectContent>
                                                    <SelectItem value="monta">Monta Natural</SelectItem>
                                                    <SelectItem value="inseminação artificial">Inseminação Artificial</SelectItem>
                                                </SelectContent>
                                            </Select>
                                            <div className="min-h-[1.25rem]"><FormMessage /></div>
                                        </FormItem>
                                    )} />
                                    <FormField control={form.control} name="mark" render={({ field }) => (
                                        <FormItem>
                                            <FormLabel className={FL}>Marca ou sinal</FormLabel>
                                            <FormControl><Input placeholder="Ex.: Ferro da fazenda" {...field} /></FormControl>
                                            <div className="min-h-[1.25rem]"><FormMessage /></div>
                                        </FormItem>
                                    )} />
                                    <FormField control={form.control} name="currentPaddockId" render={({ field }) => (
                                        <FormItem>
                                            <FormLabel className={FL}>Piquete</FormLabel>
                                            <PaddockSelect
                                                value={field.value ?? null}
                                                onChange={(id) => field.onChange(id)}
                                                includeNone
                                                placeholder="Sem piquete"
                                                className="w-full"
                                            />
                                            <div className="min-h-[1.25rem]"><FormMessage /></div>
                                        </FormItem>
                                    )} />
                                </div>
                                <FormField control={form.control} name="observation" render={({ field }) => (
                                    <FormItem>
                                        <FormLabel className={FL}>Observações <span className="text-xs font-normal text-muted-foreground">(opcional)</span></FormLabel>
                                        <FormControl>
                                            <Textarea placeholder="Ex.: comprada na feira de março, mansa, cicatriz na orelha esquerda…" {...field} />
                                        </FormControl>
                                        <div className="min-h-[1.25rem]"><FormMessage /></div>
                                    </FormItem>
                                )} />
                            </div>
                        )}

                        {/* Step 2 — Genealogia */}
                        {step === 2 && (
                            <div>
                                <SectionHead icon={Dna} title="Raça" sub="Informe a raça do animal" />
                                <div className="mb-6">
                                    <FormField control={form.control} name="breed" render={({ field }) => (
                                        <FormItem>
                                            <FormLabel className={FL}>Raça <span className="text-destructive">*</span></FormLabel>
                                            <FormControl><Input placeholder="Ex.: Nelore" {...field} /></FormControl>
                                            <div className="min-h-[1.25rem]"><FormMessage /></div>
                                        </FormItem>
                                    )} />
                                </div>
                                <SectionHead icon={Mars} title="Informações do Pai" sub="Opcional — deixe em branco se não souber" accentBg="bg-[#e0ecff]" />
                                <BovineParentPicker
                                    sex="macho"
                                    linked={linkedFather}
                                    onSelect={handleSelectFather}
                                    onClear={handleClearFather}
                                />
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-x-6 gap-y-4 mb-6">
                                    <FormField control={form.control} name="fatherEarTag" render={({ field }) => (
                                        <FormItem>
                                            <FormLabel className={FL}>Brinco do pai</FormLabel>
                                            <FormControl><Input placeholder="Ex.: 1042" inputMode="numeric" {...field} className="font-mono tracking-[.04em] tabular-nums" /></FormControl>
                                            <div className="min-h-[1.25rem]"><FormMessage /></div>
                                        </FormItem>
                                    )} />
                                    <FormField control={form.control} name="fatherName" render={({ field }) => (
                                        <FormItem>
                                            <FormLabel className={FL}>Nome do pai</FormLabel>
                                            <FormControl><Input placeholder="Ex.: Trovão" {...field} /></FormControl>
                                            <div className="min-h-[1.25rem]"><FormMessage /></div>
                                        </FormItem>
                                    )} />
                                    <FormField control={form.control} name="fatherBreed" render={({ field }) => (
                                        <FormItem>
                                            <FormLabel className={FL}>Raça do pai</FormLabel>
                                            <FormControl><Input placeholder="Ex.: Angus" {...field} /></FormControl>
                                            <div className="min-h-[1.25rem]"><FormMessage /></div>
                                        </FormItem>
                                    )} />
                                </div>
                                <SectionHead icon={Venus} title="Informações da Mãe" sub="Opcional — deixe em branco se não souber" accentBg="bg-[#fce8f3]" />
                                <BovineParentPicker
                                    sex="fêmea"
                                    linked={linkedMother}
                                    onSelect={handleSelectMother}
                                    onClear={handleClearMother}
                                />
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-x-6 gap-y-4">
                                    <FormField control={form.control} name="motherEarTag" render={({ field }) => (
                                        <FormItem>
                                            <FormLabel className={FL}>Brinco da mãe</FormLabel>
                                            <FormControl><Input placeholder="Ex.: 0987" inputMode="numeric" {...field} className="font-mono tracking-[.04em] tabular-nums" /></FormControl>
                                            <div className="min-h-[1.25rem]"><FormMessage /></div>
                                        </FormItem>
                                    )} />
                                    <FormField control={form.control} name="motherName" render={({ field }) => (
                                        <FormItem>
                                            <FormLabel className={FL}>Nome da mãe</FormLabel>
                                            <FormControl><Input placeholder="Ex.: Estrela" {...field} /></FormControl>
                                            <div className="min-h-[1.25rem]"><FormMessage /></div>
                                        </FormItem>
                                    )} />
                                    <FormField control={form.control} name="motherBreed" render={({ field }) => (
                                        <FormItem>
                                            <FormLabel className={FL}>Raça da mãe</FormLabel>
                                            <FormControl><Input placeholder="Ex.: Nelore" {...field} /></FormControl>
                                            <div className="min-h-[1.25rem]"><FormMessage /></div>
                                        </FormItem>
                                    )} />
                                </div>
                            </div>
                        )}

                        {/* Step 3 — Nascimento */}
                        {step === 3 && (
                            <div>
                                <SectionHead icon={Baby} title="Nascimento" sub="Data de nascimento e peso ao nascer" />
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4 mb-7">
                                    <FormField control={form.control} name="dateOfBirth" render={({ field }) => (
                                        <FormItem className="flex flex-col">
                                            <FormLabel className={cn(FL, "mb-1")}>Data de nascimento</FormLabel>
                                            <Popover>
                                                <PopoverTrigger asChild>
                                                    <FormControl>
                                                        <Button variant="outline" className={cn("h-10 pl-3 text-left font-normal", !field.value && "text-muted-foreground")}>
                                                            {field.value ? format(field.value, "PPP", { locale: ptBR }) : <span>Escolha uma data</span>}
                                                            <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                                        </Button>
                                                    </FormControl>
                                                </PopoverTrigger>
                                                <PopoverContent className="w-auto p-0" align="start">
                                                    <Calendar captionLayout="dropdown" mode="single" selected={field.value || undefined} onSelect={field.onChange} disabled={(date) => date > new Date() || date < new Date("1900-01-01")} initialFocus />
                                                </PopoverContent>
                                            </Popover>
                                            <div className="min-h-[1.25rem] mt-1"><FormMessage /></div>
                                        </FormItem>
                                    )} />
                                    <FormField control={form.control} name="weightInBirthKG" render={({ field }) => (
                                        <FormItem>
                                            <FormLabel className={FL}>Peso ao nascer <span className="text-xs font-normal text-muted-foreground">(kg)</span></FormLabel>
                                            <div className="relative">
                                                <FormControl>
                                                    <Input type="number" inputMode="decimal" placeholder="Ex.: 35" {...field} value={field.value ?? ""} className="pr-10 tabular-nums" />
                                                </FormControl>
                                                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[12px] font-semibold text-muted-foreground pointer-events-none">kg</span>
                                            </div>
                                            <div className="min-h-[1.25rem]"><FormMessage /></div>
                                        </FormItem>
                                    )} />
                                </div>

                                {/* Financeiro (Phase 1) — opcional, mas visualmente sugerido */}
                                <SectionHead icon={DollarSign} title="Financeiro" sub="Opcional — custo e data de aquisição" />
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4 mb-7">
                                    <FormField control={form.control} name="acquisitionCost" render={({ field }) => (
                                        <FormItem>
                                            <FormLabel className={FL}>Custo de aquisição <span className="text-xs font-normal text-muted-foreground">(R$)</span></FormLabel>
                                            <div className="relative">
                                                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[12px] font-semibold text-muted-foreground pointer-events-none">R$</span>
                                                <FormControl>
                                                    <Input type="number" inputMode="decimal" step="0.01" min="0" placeholder="Ex.: 2500,00" {...field} value={field.value ?? ""} className="pl-9 tabular-nums" />
                                                </FormControl>
                                            </div>
                                            <div className="min-h-[1.25rem]"><FormMessage /></div>
                                        </FormItem>
                                    )} />
                                    <FormField control={form.control} name="acquisitionDate" render={({ field }) => (
                                        <FormItem className="flex flex-col">
                                            <FormLabel className={cn(FL, "mb-1")}>Data de aquisição</FormLabel>
                                            <Popover>
                                                <PopoverTrigger asChild>
                                                    <FormControl>
                                                        <Button variant="outline" className={cn("h-10 pl-3 text-left font-normal", !field.value && "text-muted-foreground")}>
                                                            {field.value ? format(field.value, "PPP", { locale: ptBR }) : <span>Escolha uma data</span>}
                                                            <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                                        </Button>
                                                    </FormControl>
                                                </PopoverTrigger>
                                                <PopoverContent className="w-auto p-0" align="start">
                                                    <Calendar captionLayout="dropdown" mode="single" selected={field.value || undefined} onSelect={field.onChange} disabled={(date) => date > new Date() || date < new Date("1900-01-01")} initialFocus />
                                                </PopoverContent>
                                            </Popover>
                                            <div className="min-h-[1.25rem] mt-1"><FormMessage /></div>
                                        </FormItem>
                                    )} />
                                </div>

                                {/* Summary of previous steps */}
                                <div className="bg-muted/40 border border-border rounded-xl px-[18px] py-4">
                                    <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-[.05em] text-muted-foreground mb-3">
                                        <Info className="w-[13px] h-[13px]" />
                                        Resumo do cadastro
                                    </div>
                                    <div className="grid grid-cols-[repeat(auto-fill,minmax(160px,1fr))] gap-2">
                                        <SummaryChip icon={Tag}     label="Brinco" value={watchedValues.earTag || "—"} />
                                        <SummaryChip icon={Pencil}  label="Nome"   value={watchedValues.name} />
                                        <SummaryChip
                                            icon={watchedValues.sex === "macho" ? Mars : Venus}
                                            label="Sexo"
                                            value={watchedValues.sex === "macho" ? "Macho" : watchedValues.sex === "fêmea" ? "Fêmea" : ""}
                                        />
                                        <SummaryChip icon={Activity}  label="Status" value={watchedValues.status} />
                                        <SummaryChip icon={Dna}       label="Raça"   value={watchedValues.breed} />
                                        {watchedValues.fatherName && <SummaryChip icon={GitBranch} label="Pai" value={watchedValues.fatherName} />}
                                        {watchedValues.motherName && <SummaryChip icon={Heart}     label="Mãe" value={watchedValues.motherName} />}
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* ── Footer ─────────────────────────────────── */}
                    <div className="px-7 py-4 border-t border-border flex items-center justify-between gap-3 bg-muted/40">
                        <div>
                            {step > 1 && (
                                <Button type="button" variant="outline" size="lg" onClick={handleBack} disabled={isSubmitting}>
                                    <ArrowLeft className="mr-2 h-4 w-4" /> Voltar
                                </Button>
                            )}
                        </div>
                        <div className="flex gap-2.5 items-center">
                            {step < 3 && (
                                <Button type="button" size="lg" onClick={handleNext} disabled={submitDisabled}>
                                    Próximo <ArrowRight className="ml-2 h-4 w-4" />
                                </Button>
                            )}
                            {step === 3 && (
                                <Button
                                    type="submit"
                                    size="lg"
                                    disabled={isSubmitting}
                                    className="px-8 font-semibold"
                                >
                                    {isSubmitting
                                        ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Cadastrando…</>
                                        : <><Save className="mr-2 h-4 w-4" /> Cadastrar animal</>
                                    }
                                </Button>
                            )}
                        </div>
                    </div>

                </div>
            </form>
        </Form>
    );
}
