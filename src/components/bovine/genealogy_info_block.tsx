'use client';

import { useState } from 'react';

// --- IMPORTS DOS COMPONENTES SHADCN E ÍCONES ---
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Edit, Save, XCircle, GitBranch, Mars, Venus, User, Tag, Dna, Loader2 } from 'lucide-react';
import { Bovine } from '@/lib/models/bovine';

export default function GenealogyBlock({ initialData, onSave }: { initialData: Bovine, onSave: (data: Partial<Bovine>) => Promise<void> }) {
    const [isEditing, setIsEditing] = useState(false);
    const [saving, setSaving] = useState(false);
    const [formData, setFormData] = useState(initialData);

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

    // MODO DE VISUALIZAÇÃO
    if (!isEditing) {
        return (
            <Card className='mb-8'>
                <CardHeader className="flex flex-row items-start justify-between">
                    <div>
                        <CardTitle className="flex items-center gap-2">
                            <GitBranch className="h-6 w-6 text-primary" />
                            Genealogia
                        </CardTitle>
                        <CardDescription>Informações sobre os pais do animal.</CardDescription>
                    </div>
                    <Button variant="outline" size="icon" onClick={() => setIsEditing(true)}>
                        <Edit className="h-4 w-4" />
                    </Button>
                </CardHeader>
                <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
                    {/* Seção do Pai */}
                    <div className="space-y-4">
                        <h4 className="flex items-center gap-2 font-semibold text-lg text-primary">
                            <Mars className="h-5 w-5" /> Pai
                        </h4>
                        <div className="space-y-1">
                            <p className="flex items-center gap-2 text-sm font-medium text-muted-foreground"><Tag className="h-4 w-4"/> Brinco</p>
                            <p className="text-base font-semibold">{initialData.fatherEarTag || 'Não informado'}</p>
                        </div>
                        <div className="space-y-1">
                            <p className="flex items-center gap-2 text-sm font-medium text-muted-foreground"><User className="h-4 w-4"/> Nome</p>
                            <p className="text-base font-semibold">{initialData.fatherName || 'Não informado'}</p>
                        </div>
                        <div className="space-y-1">
                            <p className="flex items-center gap-2 text-sm font-medium text-muted-foreground"><Dna className="h-4 w-4"/> Raça</p>
                            <p className="text-base font-semibold">{initialData.fatherBreed || 'Não informado'}</p>
                        </div>
                    </div>

                    {/* Seção da Mãe */}
                    <div className="space-y-4">
                        <h4 className="flex items-center gap-2 font-semibold text-lg text-pink-500">
                            <Venus className="h-5 w-5" /> Mãe
                        </h4>
                         <div className="space-y-1">
                            <p className="flex items-center gap-2 text-sm font-medium text-muted-foreground"><Tag className="h-4 w-4"/> Brinco</p>
                            <p className="text-base font-semibold">{initialData.motherEarTag || 'Não informado'}</p>
                        </div>
                        <div className="space-y-1">
                            <p className="flex items-center gap-2 text-sm font-medium text-muted-foreground"><User className="h-4 w-4"/> Nome</p>
                            <p className="text-base font-semibold">{initialData.motherName || 'Não informado'}</p>
                        </div>
                        <div className="space-y-1">
                            <p className="flex items-center gap-2 text-sm font-medium text-muted-foreground"><Dna className="h-4 w-4"/> Raça</p>
                            <p className="text-base font-semibold">{initialData.motherBreed || 'Não informado'}</p>
                        </div>
                    </div>
                </CardContent>
            </Card>
        )
    }

    // MODO DE EDIÇÃO
    return (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between">
                <div>
                    <CardTitle className="flex items-center gap-2">
                        <Edit className="h-6 w-6 text-primary" />
                        Editando Genealogia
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
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
                {/* Formulário do Pai */}
                <div className="space-y-4 rounded-lg border p-4">
                    <h4 className="flex items-center gap-2 font-semibold text-lg text-primary">
                        <Mars className="h-5 w-5" /> Pai
                    </h4>
                    <div className="space-y-2">
                        <Label htmlFor="fatherEarTag">Brinco do Pai</Label>
                        <Input id="fatherEarTag" value={formData.fatherEarTag || ''} onChange={e => setFormData({...formData, fatherEarTag: e.target.value})} />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="fatherName">Nome do Pai</Label>
                        <Input id="fatherName" value={formData.fatherName || ''} onChange={e => setFormData({...formData, fatherName: e.target.value})} />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="fatherBreed">Raça do Pai</Label>
                        <Input id="fatherBreed" value={formData.fatherBreed || ''} onChange={e => setFormData({...formData, fatherBreed: e.target.value})} />
                    </div>
                </div>

                {/* Formulário da Mãe */}
                <div className="space-y-4 rounded-lg border p-4">
                    <h4 className="flex items-center gap-2 font-semibold text-lg text-pink-500">
                        <Venus className="h-5 w-5" /> Mãe
                    </h4>
                    <div className="space-y-2">
                        <Label htmlFor="motherEarTag">Brinco da Mãe</Label>
                        <Input id="motherEarTag" value={formData.motherEarTag || ''} onChange={e => setFormData({...formData, motherEarTag: e.target.value})} />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="motherName">Nome da Mãe</Label>
                        <Input id="motherName" value={formData.motherName || ''} onChange={e => setFormData({...formData, motherName: e.target.value})} />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="motherBreed">Raça da Mãe</Label>
                        <Input id="motherBreed" value={formData.motherBreed || ''} onChange={e => setFormData({...formData, motherBreed: e.target.value})} />
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}