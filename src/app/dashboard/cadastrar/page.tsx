'use client';

import { useState } from 'react';

import { useForm, DefaultValues, Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { AddAnimalForm } from '@/components/add-animal-form';
import { bovineZodSchema, Bovine } from '@/lib/validators';


export default function AdicionarAnimalPage() {
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [ resetSteps, setResetSteps ] = useState(false);


    const form = useForm<Bovine>({
        resolver: zodResolver(bovineZodSchema) as Resolver<Bovine>,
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
        } as unknown as Bovine,
    });

    async function onSubmit(data: Bovine) {
        setIsSubmitting(true);
        try {
            // The data object now contains all form fields
            const response = await fetch('/api/bovinos', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data),
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => null);
                const errorMessage = errorData?.message || "Falha ao salvar o animal.";
                throw new Error(errorMessage);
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
        <div className="container mx-auto p-6 md:p-10">
            <h1 className="text-3xl font-bold mb-6">Adicionar Novo Animal</h1>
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