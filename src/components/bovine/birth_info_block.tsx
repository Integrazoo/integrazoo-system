'use client';

import { useState, useMemo } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { Calendar as CalendarIcon, Edit, Save, XCircle, Baby, Weight, Loader2 } from 'lucide-react';
import { format, differenceInDays, differenceInMonths } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { cn } from '@/lib/utils'; 
import { Bovine } from '@/lib/models/bovine';

function computeAge(dob: Date | undefined | null): string | null {
    if (!dob) return null;
    const now = new Date();
    const totalMonths = differenceInMonths(now, dob);
    const years = Math.floor(totalMonths / 12);
    const months = totalMonths % 12;
    if (years === 0 && months === 0) {
        const days = differenceInDays(now, dob);
        return `${days} dia${days !== 1 ? 's' : ''}`;
    }
    if (years === 0) return `${months} mês${months !== 1 ? 'es' : ''}`;
    if (months === 0) return `${years} ano${years !== 1 ? 's' : ''}`;
    return `${years}a ${months}m`;
}

export default function BirthInfoBlock({ initialData, onSave }: { initialData: Bovine, onSave: (data: Partial<Bovine>) => Promise<void> }) {
    const [isEditing, setIsEditing] = useState(false);
    const [saving, setSaving] = useState(false);
    const [formData, setFormData] = useState(initialData);

    const age = useMemo(() => computeAge(initialData.dateOfBirth), [initialData.dateOfBirth]);

    const handleSave = async () => {
        setSaving(true);
        try {
            await onSave(formData);
            setIsEditing(false);
        } catch {
            // error feedback handled by parent via toast
        } finally {
            setSaving(false);
        }
    };

    const handleCancel = () => {
        setFormData(initialData);
        setIsEditing(false);
    }
    


    if(!isEditing) {
        return (
            <Card>
                <CardHeader className="flex flex-row items-start justify-between">
                    <div>
                        <CardTitle className="flex items-center gap-2">
                            <Baby className="h-6 w-6 text-primary" />
                            Informações de Nascimento
                        </CardTitle>
                        <CardDescription>Dados sobre o nascimento do animal.</CardDescription>
                    </div>
                    <Button variant="outline" size="icon" onClick={() => setIsEditing(true)}>
                        <Edit className="h-4 w-4" />
                    </Button>
                </CardHeader>
                <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-5">
                    <div className="space-y-1">
                        <p className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                            <CalendarIcon className="h-4 w-4" /> Data de Nascimento
                        </p>
                        <p className="text-base font-semibold">
                            {initialData.dateOfBirth 
                                ? format(new Date(initialData.dateOfBirth), "dd 'de' MMMM 'de' yyyy", { locale: ptBR }) 
                                : 'Não informado'}
                        </p>
                        {age && (
                            <p className="text-sm text-emerald-600 font-medium">{age}</p>
                        )}
                    </div>
                    
                    <div className="space-y-1">
                        <p className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                            <Weight className="h-4 w-4" /> Peso ao Nascer
                        </p>
                        <p className="text-base font-semibold">
                            {initialData.weightInBirthKG ? `${initialData.weightInBirthKG} kg` : 'Não informado'}
                        </p>
                    </div>
                </CardContent>
            </Card>
        );
    }


    return (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between">
                <div>
                    <CardTitle className="flex items-center gap-2">
                         <Edit className="h-6 w-6 text-primary" />
                        Editando Informações de Nascimento
                    </CardTitle>
                    <CardDescription>Modifique os dados e clique em salvar.</CardDescription>
                </div>
                <div className="flex gap-2">
                    <Button onClick={handleSave} disabled={saving} className="bg-green-600 hover:bg-green-700">
                        {saving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
                        {saving ? 'Salvando…' : 'Salvar'}
                    </Button>
                    <Button variant="ghost" onClick={handleCancel} disabled={saving}>
                        <XCircle className="h-4 w-4 mr-2" /> Cancelar
                    </Button>
                </div>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                    <Label>Data de Nascimento</Label>
                    <Popover>
                        <PopoverTrigger asChild>
                            <Button
                                variant={"outline"}
                                className={cn(
                                    "w-full justify-start text-left font-normal",
                                    !formData.dateOfBirth && "text-muted-foreground"
                                )}
                            >
                                <CalendarIcon className="mr-2 h-4 w-4" />
                                {formData.dateOfBirth 
                                    ? format(new Date(formData.dateOfBirth), "PPP", { locale: ptBR }) 
                                    : <span>Escolha uma data</span>}
                            </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0">
                            <Calendar
                                mode="single"
                                selected={formData.dateOfBirth ? new Date(formData.dateOfBirth) : undefined}
                                onSelect={(date) => setFormData({...formData, dateOfBirth: date})}
                                initialFocus
                                disabled={(date) => date > new Date() || date < new Date("1900-01-01")}
                            />
                        </PopoverContent>
                    </Popover>
                </div>
                <div className="space-y-2">
                    <Label htmlFor="weightInBirthKG">Peso ao Nascer (kg)</Label>
                    <Input 
                        id="weightInBirthKG" 
                        type="number"
                        placeholder='Ex: 35'
                        value={formData.weightInBirthKG || ''}
                        onChange={e => setFormData({
                            ...formData, 
                            weightInBirthKG: e.target.value === '' ? undefined : Number(e.target.value)
                        })}
                    />
                </div>
            </CardContent>
        </Card>
    );
}