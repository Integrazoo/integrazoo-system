'use client';

import { useState } from 'react';
import { Bovine } from '@/lib/validators';

// --- IMPORTS DOS COMPONENTES SHADCN E ÍCONES ---
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge'; // Importe o Badge
import { 
    Edit, Save, XCircle, Tag, User, Venus, Mars, Activity, 
    Check, DollarSign, X, Milk, Beef, Info, Pencil, Dna 
} from 'lucide-react';
import { cn } from '@/lib/utils'; // Importe a função 'cn'


const StatusBadge = ({ status }: { status: Bovine['status'] }) => {
    const statusConfig = {
        ativo: {
            label: "Ativo",
            icon: <Check className="h-3.5 w-3.5" />,
            className: "bg-green-100 text-green-800 border-green-200",
        },
        vendido: {
            label: "Vendido",
            icon: <DollarSign className="h-3.5 w-3.5" />,
            className: "bg-amber-100 text-amber-800 border-amber-200",
        },
        finalizado: {
            label: "Finalizado",
            icon: <X className="h-3.5 w-3.5" />,
            className: "bg-slate-100 text-slate-800 border-slate-200",
        },
        morto: {
            label: "Morto",
            icon: <X className="h-3.5 w-3.5" />,
            className: "bg-red-100 text-red-800 border-red-200",
        },
    };

    const config = statusConfig[status || 'ativo'];

    if (!config) return null;

    return (
        <Badge variant="outline" className={cn("flex items-center gap-1.5 w-fit text-sm font-semibold capitalize", config.className)}>
            {config.icon}
            {config.label}
        </Badge>
    );
};

// --- COMPONENTE PRINCIPAL ATUALIZADO ---
export default function BasicInfoBlock({ initialData, onSave }: { initialData: Bovine, onSave: (data: Partial<Bovine>) => void }) {
    const [isEditing, setIsEditing] = useState(false);
    const [formData, setFormData] = useState(initialData);

    const handleSave = async () => {
        // ... (sua lógica de salvar)
        onSave(formData);
        setIsEditing(false);
    };
    
    const handleCancel = () => {
        setFormData(initialData);
        setIsEditing(false);
    }
    
    // MODO DE VISUALIZAÇÃO
    if (!isEditing) {
        return (
            <Card>
                <CardHeader className="flex flex-row items-start justify-between">
                    <div>
                        <CardTitle className="flex items-center gap-2">
                            <Info className="h-6 w-6 text-primary" />
                            Informações Básicas
                        </CardTitle>
                        <CardDescription>Dados principais de identificação do animal.</CardDescription>
                    </div>
                    <Button variant="outline" size="icon" onClick={() => setIsEditing(true)}>
                        <Edit className="h-4 w-4" />
                    </Button>
                </CardHeader>
                <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-5">
                    
                    {/* Campos com ícones */}
                    <div className="space-y-1">
                        <p className="flex items-center gap-2 text-sm font-medium text-muted-foreground"><Tag className="h-4 w-4"/> Brinco</p>
                        <p className="text-base font-semibold">{initialData.earTag || 'Não informado'}</p>
                    </div>

                    <div className="space-y-1">
                        <p className="flex items-center gap-2 text-sm font-medium text-muted-foreground"><User className="h-4 w-4"/> Nome</p>
                        <p className="text-base font-semibold">{initialData.name || 'Não informado'}</p>
                    </div>

                    <div className="space-y-1">
                        <p className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                            {initialData.sex === 'fêmea' ? <Venus className="h-4 w-4"/> : <Mars className="h-4 w-4"/>} Sexo
                        </p>
                        <p className="text-base font-semibold capitalize">{initialData.sex || 'Não informado'}</p>
                    </div>

                     <div className="space-y-1">
                        <p className="flex items-center gap-2 text-sm font-medium text-muted-foreground"><Activity className="h-4 w-4"/> Status</p>
                        <StatusBadge status={initialData.status} />
                    </div>

                    <div className="space-y-1">
                        <p className="flex items-center gap-2 text-sm font-medium text-muted-foreground"><Dna className="h-4 w-4"/> Raça</p>
                        <p className="text-base font-semibold">{initialData.breed || 'Não informado'}</p>
                    </div>

                    <div className="space-y-1">
                        <p className="flex items-center gap-2 text-sm font-medium text-muted-foreground"><Pencil className="h-4 w-4"/> Marca</p>
                        <p className="text-base font-semibold">{initialData.mark || 'Não informado'}</p>
                    </div>

                    <div className="space-y-1">
                        <p className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                            {initialData.breeding === 'monta' ? <Milk className="h-4 w-4"/> : <Beef className="h-4 w-4"/>} Criação
                        </p>
                        <p className="text-base font-semibold capitalize">
                            {initialData.breeding?.replace('gado_de_', 'Gado de ') || 'Não informado'}
                        </p>
                    </div>

                    <div className="space-y-1 col-span-full">
                        <p className="flex items-center gap-2 text-sm font-medium text-muted-foreground"><Info className="h-4 w-4"/> Observação</p>
                        <p className="text-base font-semibold text-muted-foreground italic">
                            {initialData.observation || 'Nenhuma observação.'}
                        </p>
                    </div>
                </CardContent>
            </Card>
        );
    }

    // MODO DE EDIÇÃO (já estava bom, pequenas mudanças)
    return (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between">
                <div>
                    <CardTitle className="flex items-center gap-2">
                        <Edit className="h-6 w-6 text-primary" />
                        Editando Informações Básicas
                    </CardTitle>
                    <CardDescription>Modifique os dados e clique em salvar.</CardDescription>
                </div>
                <div className="flex gap-2">
                    <Button onClick={handleSave} className="bg-green-600 hover:bg-green-700">
                        <Save className="h-4 w-4 mr-2" /> Salvar
                    </Button>
                    <Button variant="ghost" onClick={handleCancel}>
                        <XCircle className="h-4 w-4 mr-2" /> Cancelar
                    </Button>
                </div>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                 <div className="space-y-2">
                    <Label htmlFor="earTag">Brinco</Label>
                    <Input id="earTag" value={formData.earTag} disabled />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="name">Nome</Label>
                    <Input id="name" value={formData.name || ''} onChange={(e) => setFormData({...formData, name: e.target.value})} />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="sex">Sexo</Label>
                    <Select value={formData.sex} onValueChange={(value) => setFormData({...formData, sex: value as 'macho' | 'fêmea'})}>
                        <SelectTrigger id="sex"><SelectValue placeholder="Selecione o sexo" /></SelectTrigger>
                        <SelectContent>
                            <SelectItem value="macho">Macho</SelectItem>
                            <SelectItem value="fêmea">Fêmea</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
                 <div className="space-y-2">
                    <Label htmlFor="status">Status</Label>
                    <Select value={formData.status} onValueChange={(value) => setFormData({...formData, status: value as any})}>
                        <SelectTrigger id="status"><SelectValue placeholder="Selecione o status" /></SelectTrigger>
                        <SelectContent>
                            <SelectItem value="ativo">Ativo</SelectItem>
                            <SelectItem value="vendido">Vendido</SelectItem>
                            <SelectItem value="morto">Morto</SelectItem>
                            <SelectItem value="desmamado">Desmamado</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
                <div className="space-y-2">
                    <Label htmlFor="breed">Raça</Label>
                    <Input id="breed" value={formData.breed || ''} onChange={(e) => setFormData({...formData, breed: e.target.value})} />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="mark">Marca</Label>
                    <Input id="mark" value={formData.mark || ''} onChange={(e) => setFormData({...formData, mark: e.target.value})} />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="breeding">Criação</Label>
                     <Select value={formData.breeding} onValueChange={(value) => setFormData({...formData, breeding: value as any})}>
                        <SelectTrigger id="breeding"><SelectValue placeholder="Tipo de criação" /></SelectTrigger>
                        <SelectContent>
                            <SelectItem value="gado_de_corte">Gado de Corte</SelectItem>
                            <SelectItem value="gado_de_leite">Gado de Leite</SelectItem>
                            <SelectItem value="gado_misto">Gado Misto</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
                <div className="space-y-2 col-span-full">
                    <Label htmlFor="observation">Observação</Label>
                    <Textarea id="observation" value={formData.observation || ''} onChange={(e) => setFormData({...formData, observation: e.target.value})} />
                </div>
            </CardContent>
        </Card>
    );
}