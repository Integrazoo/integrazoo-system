'use client';

import { Card, CardContent } from '@/components/ui/card';
import { InlineEditableField } from '@/components/ui/inline-editable-field';
import { Bovine } from '@/lib/models/bovine';
import { Mars, Venus, Tag, User, Dna } from 'lucide-react';

interface GenealogyBlockProps {
  initialData: Bovine;
  onSave: (data: Partial<Bovine>) => Promise<void>;
}

export default function GenealogyBlock({ initialData, onSave }: GenealogyBlockProps) {
  const handleFieldSave = (field: keyof Bovine) => async (newValue: any) => {
    await onSave({ [field]: newValue || undefined });
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {/* ── Father ───────────────────────────────────────────── */}
      <Card className="overflow-hidden pt-0 gap-0">
        <div className="flex items-center gap-2.5 bg-muted/30 border-b px-5 py-3.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#e0ecff] text-[#2563eb]">
            <Mars className="h-4 w-4" />
          </div>
          <span className="font-semibold text-sm">Pai</span>
        </div>
        <CardContent className="px-5 pt-5 pb-5 space-y-4">
          <InlineEditableField
            label="Brinco"
            icon={<Tag className="h-3 w-3" />}
            value={initialData.fatherEarTag ?? ''}
            onSave={handleFieldSave('fatherEarTag')}
          />
          <InlineEditableField
            label="Nome"
            icon={<User className="h-3 w-3" />}
            value={initialData.fatherName ?? ''}
            onSave={handleFieldSave('fatherName')}
          />
          <InlineEditableField
            label="Raça"
            icon={<Dna className="h-3 w-3" />}
            value={initialData.fatherBreed ?? ''}
            onSave={handleFieldSave('fatherBreed')}
          />
        </CardContent>
      </Card>

      {/* ── Mother ───────────────────────────────────────────── */}
      <Card className="overflow-hidden pt-0 gap-0">
        <div className="flex items-center gap-2.5 bg-muted/30 border-b px-5 py-3.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#fce8f3] text-[#b5337a]">
            <Venus className="h-4 w-4" />
          </div>
          <span className="font-semibold text-sm">Mãe</span>
        </div>
        <CardContent className="px-5 pt-5 pb-5 space-y-4">
          <InlineEditableField
            label="Brinco"
            icon={<Tag className="h-3 w-3" />}
            value={initialData.motherEarTag ?? ''}
            onSave={handleFieldSave('motherEarTag')}
          />
          <InlineEditableField
            label="Nome"
            icon={<User className="h-3 w-3" />}
            value={initialData.motherName ?? ''}
            onSave={handleFieldSave('motherName')}
          />
          <InlineEditableField
            label="Raça"
            icon={<Dna className="h-3 w-3" />}
            value={initialData.motherBreed ?? ''}
            onSave={handleFieldSave('motherBreed')}
          />
        </CardContent>
      </Card>
    </div>
  );
}
