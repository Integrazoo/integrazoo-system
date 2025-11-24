// components/add-animal-form.tsx

"use client";

import { useEffect, useState, useCallback } from "react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { CalendarIcon, ArrowLeft, ArrowRight, User, Dna, Baby, Check, Loader2 } from "lucide-react";
import { UseFormReturn } from 'react-hook-form';

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { BovineForm } from "@/lib/models/bovine";

type FieldName = keyof BovineForm;

interface AddAnimalFormProps {
    onSubmit: (data: BovineForm) => Promise<void>;
    isSubmitting: boolean;
    form: UseFormReturn<BovineForm>;
    resetSteps: boolean,
    setResetSteps: (reset: boolean) => void
}

const steps = [
    { id: 1, name: 'Informações Básicas', icon: User },
    { id: 2, name: 'Genealogia', icon: Dna },
    { id: 3, name: 'Nascimento', icon: Baby },
];

export function AddAnimalForm({ onSubmit, isSubmitting, form, resetSteps, setResetSteps }: AddAnimalFormProps) {
    const [step, setStep] = useState(1);


    const [isCheckingEarTag, setIsCheckingEarTag] = useState(false);
    const [earTagStatus, setEarTagStatus] = useState<{ message: string; available: boolean | null }>({
        message: '',
        available: null,
    });

    // "Observa" o valor do campo 'earTag' do formulário
    const earTagValue = form.watch('earTag');

    useEffect(() => {
        if (resetSteps) {
            setStep(1);
            setResetSteps(false);
        }
    }, [resetSteps, setResetSteps]);

    // Função de verificação com useCallback para otimização
    const checkEarTagAvailability = useCallback(async (tag: string) => {
        setIsCheckingEarTag(true);
        setEarTagStatus({ message: 'Verificando...', available: null });

        try {
            const response = await fetch(`/api/bovinos/verificar-brinco/${tag}`);
            const data = await response.json();

            if (data.disponivel) {
                setEarTagStatus({ message: 'Brinco disponível!', available: true });
                form.clearErrors('earTag');
            } else {
                setEarTagStatus({ message: 'Este brinco já está em uso.', available: false });
                form.setError('earTag', {
                    type: 'manual',
                    message: 'Este brinco já está em uso.',
                });
            }
        } catch (error) {
            setEarTagStatus({ message: 'Erro ao verificar brinco.', available: null });
        } finally {
            setIsCheckingEarTag(false);
        }
    }, [form]);

    // Efeito com Debounce para chamar a verificação
    useEffect(() => {
        setEarTagStatus({ message: '', available: null });
        form.clearErrors('earTag');

        if (!earTagValue || earTagValue.length < 1) {
            return;
        }

        const handler = setTimeout(() => {
            checkEarTagAvailability(earTagValue);
        }, 800);

        return () => {
            clearTimeout(handler);
        };
    }, [earTagValue, checkEarTagAvailability, form]);

    const handleNext = async () => {
        let fieldsToValidate: FieldName[] = [];
        if (step === 1) {
            fieldsToValidate = ['earTag', 'sex'];
        }
        if (step === 2) {
            fieldsToValidate = ['breed'];
        }

        const isValid = await form.trigger(fieldsToValidate);

        if (isValid) {
            setStep(prev => prev + 1);
        }
    };

    const handleBack = () => {
        setStep(prev => prev - 1);
    };

    return (
        <Card className="w-full">
            <Form {...form}>
                <form className="flex flex-col gap-4" onSubmit={form.handleSubmit(onSubmit)}>
                    <CardHeader>
                        <div className="">
                            <div className="flex justify-center items-center mb-6">
                                {steps.map((s, index) => (
                                    <div key={s.id} className={cn("flex items-center", steps.length - 1 == index ? "" : "w-full")}>
                                        <div className="flex flex-col items-center">
                                            <div className={cn("w-10 h-10 rounded-full flex items-center justify-center transition-all duration-300", step > s.id && "bg-primary text-primary-foreground", step === s.id && "bg-primary text-primary-foreground border-2 border-primary-foreground ring-2 ring-primary", step < s.id && "bg-muted-foreground/30 text-muted-foreground")}>
                                                {step > s.id ? <Check className="w-6 h-6" /> : <s.icon className="w-5 h-5" />}
                                            </div>
                                            <p className={cn("text-sm mt-2 text-center", step === s.id ? "font-semibold text-primary" : "text-muted-foreground")}>{s.name}</p>
                                        </div>
                                        {index < steps.length - 1 && (<div className={cn("flex-1 h-1 mx-4 transition-colors duration-300", step > s.id ? "bg-primary" : "bg-muted-foreground/30")} />)}
                                    </div>
                                ))}
                            </div>
                        </div>
                        <Separator />
                        <CardTitle className="pt-4">Etapa {step}: {steps[step - 1].name}</CardTitle>
                        <CardDescription>Preencha as informações abaixo.</CardDescription>
                    </CardHeader>

                    <CardContent className="space-y-8 min-h-[350px]">
                        {step === 1 && (
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-x-6 gap-y-4">
                                <FormField control={form.control} name="earTag" render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Nº do Brinco *</FormLabel>
                                        <FormControl><Input placeholder="Ex: 1234" {...field} /></FormControl>
                                        <div className="min-h-[1.25rem]">
                                            {isCheckingEarTag ? ( // Se estiver verificando...
                                                <p className="text-sm text-muted-foreground flex items-center">
                                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                                    Verificando...
                                                </p>
                                            ) : earTagStatus.available === true ? ( // Se estiver disponível (sucesso)...
                                                <p className="text-sm text-green-600">
                                                    {earTagStatus.message}
                                                </p>
                                            ) : (
                                                // Se for um erro (available === false) ou estado inicial (null),
                                                // não mostramos nada aqui e deixamos o <FormMessage /> fazer o trabalho.
                                                <FormMessage />
                                            )}
                                        </div>
                                    </FormItem>
                                )} />
                                {/* O resto dos campos do passo 1 */}
                                <FormField control={form.control} name="name" render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Nome</FormLabel>
                                        <FormControl><Input placeholder="Ex: Mimosa" {...field} /></FormControl>
                                        <div className="min-h-[1.25rem]"><FormMessage /></div>
                                    </FormItem>
                                )} />
                                <FormField control={form.control} name="sex" render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Sexo *</FormLabel>
                                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                                            <FormControl className="w-full"><SelectTrigger><SelectValue placeholder="Selecione o sexo" /></SelectTrigger></FormControl>
                                            <SelectContent>
                                                <SelectItem value="macho">Macho</SelectItem>
                                                <SelectItem value="fêmea">Fêmea</SelectItem>
                                            </SelectContent>
                                        </Select>
                                        <div className="min-h-[1.25rem]"><FormMessage /></div>
                                    </FormItem>
                                )} />
                                <FormField control={form.control} name="status" render={({ field }) => (
                                    <FormItem className="">
                                        <FormLabel>Status</FormLabel>
                                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                                            <FormControl className="w-full"><SelectTrigger><SelectValue placeholder="Selecione o status" /></SelectTrigger></FormControl>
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
                                        <FormLabel>Reprodução</FormLabel>
                                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                                            <FormControl className="w-full"><SelectTrigger><SelectValue placeholder="Selecione a aptidão" /></SelectTrigger></FormControl>
                                            <SelectContent>
                                                <SelectItem value="monta">Monta</SelectItem>
                                                <SelectItem value="inseminação artificial">Inseminação artificial</SelectItem>
                                            </SelectContent>
                                        </Select>
                                        <div className="min-h-[1.25rem]"><FormMessage /></div>
                                    </FormItem>
                                )} />
                                <FormField control={form.control} name="mark" render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Marca ou Sinal</FormLabel>
                                        <FormControl><Input placeholder="Ex: Marca da fazenda" {...field} /></FormControl>
                                        <div className="min-h-[1.25rem]"><FormMessage /></div>
                                    </FormItem>
                                )} />
                                <div className="md:col-span-3">
                                    <FormField control={form.control} name="observation" render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Observações</FormLabel>
                                            <FormControl><Textarea placeholder="Qualquer observação relevante sobre o animal..." {...field} /></FormControl>
                                            <div className="min-h-[1.25rem]"><FormMessage /></div>
                                        </FormItem>
                                    )} />
                                </div>
                            </div>
                        )}
                        {step === 2 && (
                            <div className="space-y-6">
                                <FormField control={form.control} name="breed" render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Raça *</FormLabel>
                                        <FormControl><Input placeholder="Ex: Nelore" {...field} /></FormControl>
                                        <div className="min-h-[1.25rem]"><FormMessage /></div>
                                    </FormItem>
                                )} />
                                <Separator />
                                <div className="space-y-2">
                                    <h3 className="text-md font-medium">Informações do Pai</h3>
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-x-6 gap-y-4">
                                        <FormField control={form.control} name="fatherEarTag" render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Brinco do Pai</FormLabel>
                                                <FormControl><Input placeholder="Brinco do reprodutor" {...field} /></FormControl>
                                                <div className="min-h-[1.25rem]"><FormMessage /></div>
                                            </FormItem>
                                        )} />
                                        <FormField control={form.control} name="fatherName" render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Nome do Pai</FormLabel>
                                                <FormControl><Input placeholder="Nome do reprodutor" {...field} /></FormControl>
                                                <div className="min-h-[1.25rem]"><FormMessage /></div>
                                            </FormItem>
                                        )} />
                                        <FormField control={form.control} name="fatherBreed" render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Raça do Pai</FormLabel>
                                                <FormControl><Input placeholder="Raça do reprodutor" {...field} /></FormControl>
                                                <div className="min-h-[1.25rem]"><FormMessage /></div>
                                            </FormItem>
                                        )} />
                                    </div>
                                </div>
                                <Separator />
                                <div className="space-y-2">
                                    <h3 className="text-md font-medium">Informações da Mãe</h3>
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-x-6 gap-y-4">
                                        <FormField control={form.control} name="motherEarTag" render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Brinco da Mãe</FormLabel>
                                                <FormControl><Input placeholder="Brinco da matriz" {...field} /></FormControl>
                                                <div className="min-h-[1.25rem]"><FormMessage /></div>
                                            </FormItem>
                                        )} />
                                        <FormField control={form.control} name="motherName" render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Nome da Mãe</FormLabel>
                                                <FormControl><Input placeholder="Nome da matriz" {...field} /></FormControl>
                                                <div className="min-h-[1.25rem]"><FormMessage /></div>
                                            </FormItem>
                                        )} />
                                        <FormField control={form.control} name="motherBreed" render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Raça da Mãe</FormLabel>
                                                <FormControl><Input placeholder="Raça da matriz" {...field} /></FormControl>
                                                <div className="min-h-[1.25rem]"><FormMessage /></div>
                                            </FormItem>
                                        )} />
                                    </div>
                                </div>
                            </div>
                        )}
                        {step === 3 && (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                                <FormField control={form.control} name="dateOfBirth" render={({ field }) => (
                                    <FormItem className="flex flex-col">
                                        <FormLabel className="mb-1">Data de Nascimento</FormLabel>
                                        <Popover>
                                            <PopoverTrigger asChild>
                                                <FormControl>
                                                    <Button variant={"outline"} className={cn("pl-3 text-left font-normal", !field.value && "text-muted-foreground")}>
                                                        {field.value ? (format(field.value, "PPP", { locale: ptBR })) : (<span>Escolha uma data</span>)}
                                                        <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                                    </Button>
                                                </FormControl>
                                            </PopoverTrigger>
                                            <PopoverContent className="w-auto p-0" align="start">
                                                <Calendar  captionLayout="dropdown" mode="single" selected={field.value || undefined} onSelect={field.onChange} disabled={(date) => date > new Date() || date < new Date("1900-01-01")} initialFocus />
                                            </PopoverContent>
                                        </Popover>
                                        <div className="min-h-[1.25rem] mt-1"><FormMessage /></div>
                                    </FormItem>
                                )} />
                                <FormField control={form.control} name="weightInBirthKG" render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Peso ao Nascer (kg)</FormLabel>
                                        <FormControl><Input type="number" placeholder="Ex: 35" {...field} value={field.value ?? ''} /></FormControl>
                                        <div className="min-h-[1.25rem]"><FormMessage /></div>
                                    </FormItem>
                                )} />
                            </div>
                        )}
                    </CardContent>

                    <CardFooter className="flex justify-between">
                        <div>
                            {step > 1 && (
                                <Button type="button" variant="outline" onClick={handleBack} disabled={isSubmitting}>
                                    <ArrowLeft className="mr-2 h-4 w-4" /> Voltar
                                </Button>
                            )}
                        </div>
                        <div className="flex gap-4">
                            {step === 1 && (
                                <Button
                                    type="submit"
                                    variant="outline"
                                    disabled={isSubmitting || isCheckingEarTag || earTagStatus.available === false}
                                >
                                    {isSubmitting ? "Salvando..." : "Salvar e Pular"}
                                </Button>
                            )}
                            {step < 3 && (
                                <Button
                                    type="button"
                                    onClick={handleNext}
                                    disabled={isSubmitting || isCheckingEarTag || earTagStatus.available === false}
                                >
                                    Próximo <ArrowRight className="ml-2 h-4 w-4" />
                                </Button>
                            )}
                            {step === 3 && (
                                <Button type="submit" disabled={isSubmitting}>
                                    {isSubmitting ? "Salvando..." : "Salvar Animal"}
                                </Button>
                            )}
                        </div>
                    </CardFooter>
                </form>
            </Form>
        </Card>
    );
}