'use client';

import { useState } from 'react';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { AddAnimalForm } from '@/components/add-animal-form';
import { BovineForm, bovineFormSchema } from '@/lib/models/bovine';


export default function AdicionarAnimalPage() {
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [ resetSteps, setResetSteps ] = useState(false);

    const form = useForm<BovineForm>({
        resolver: zodResolver(bovineFormSchema) as any,
        defaultValues: {
            earTag: "",
            name: "",
            sex: undefined,
            status: 'ativo',
            breed: "",
            mark: "",
            breeding: undefined,
            observation: "",

            dateOfBirth: undefined,
            weightInBirthKG: undefined,

            fatherEarTag: "",
            fatherName: "",
            fatherBreed: "",
            motherEarTag: "",
            motherName: "",
            motherBreed: "",
        },
    });

    async function onSubmit(data: BovineForm) {
        setIsSubmitting(true);
        try {
            // Convert Date object to ISO string for API
            const payload = {
                ...data,
                dateOfBirth: data.dateOfBirth instanceof Date 
                    ? data.dateOfBirth.toISOString().split('T')[0] 
                    : data.dateOfBirth
            };

            console.log('Submitting payload:', payload);
            console.log('dateOfBirth type:', typeof payload.dateOfBirth, payload.dateOfBirth);

            const response = await fetch('/api/bovinos', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => null);
                console.error('API Error:', errorData);
                const errorMessage = errorData?.error || errorData?.message || "Falha ao salvar o animal.";
                const errorDetails = errorData?.details ? JSON.stringify(errorData.details) : '';
                throw new Error(`${errorMessage}${errorDetails ? ': ' + errorDetails : ''}`);
            }

            const body = await response.json();
            const newBovine = body.newBovine;

            toast.success(`O animal ${newBovine.earTag} foi adicionado com sucesso! 🎉`);
            form.reset();
            setResetSteps(true);
        } catch (error) {
            toast.error(error instanceof Error ? error.message : "Ocorreu um erro inesperado.");
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <div className="w-full mx-auto p-6 md:p-10">
            <div className="flex items-center gap-2.5 mb-6">
                <div className="w-[38px] h-[38px] rounded-[10px] bg-[#DFF6EA] border border-[#b3e6ce] flex items-center justify-center flex-shrink-0">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#008754" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
                    </svg>
                </div>
                <div>
                    <h1 className="text-[22px] font-extrabold tracking-tight text-foreground leading-tight">Adicionar Novo Animal</h1>
                    <p className="text-[13px] text-muted-foreground mt-1">Preencha as informações em 3 etapas simples</p>
                </div>
            </div>
            <AddAnimalForm
                form={form}
                onSubmit={onSubmit}
                isSubmitting={isSubmitting}
                resetSteps={resetSteps}
                setResetSteps={setResetSteps}
            />
        </div>
    );
}