'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { InlineEditableField } from '@/components/ui/inline-editable-field';
import { Bovine } from '@/lib/models/bovine';
import { GitBranch, Mars, Venus, Tag, User, Dna } from 'lucide-react';

interface GenealogyBlockProps {
  initialData: Bovine;
  onSave: (data: Partial<Bovine>) => Promise<void>;
}

export default function GenealogyBlock({
  initialData,
  onSave,
}: GenealogyBlockProps) {
  const handleFieldSave =
    (field: keyof Bovine) => async (newValue: any) => {
      await onSave({ [field]: newValue || undefined });
    };

  return (
    <Card className="overflow-hidden">
      <CardHeader className="bg-muted/30 border-b py-4">
        <CardTitle className="flex items-center gap-2 text-base">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <GitBranch className="h-4 w-4" />
          </div>
          Genealogia
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* ── Father ─────────────────────────── */}
          <section
            className="relative rounded-lg border bg-card p-5"
            aria-labelledby="genealogy-father"
          >
            <header className="flex items-center gap-2 mb-5">
              <div className="flex h-8 w-8 items-center justify-center rounded-md border bg-muted/40 text-muted-foreground">
                <Mars className="h-4 w-4" />
              </div>
              <h4
                id="genealogy-father"
                className="font-semibold text-xs uppercase tracking-wider text-muted-foreground"
              >
                Pai
              </h4>
            </header>
            <div className="space-y-4">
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
            </div>
          </section>

          {/* ── Mother ─────────────────────────── */}
          <section
            className="relative rounded-lg border bg-card p-5"
            aria-labelledby="genealogy-mother"
          >
            <header className="flex items-center gap-2 mb-5">
              <div className="flex h-8 w-8 items-center justify-center rounded-md border bg-muted/40 text-muted-foreground">
                <Venus className="h-4 w-4" />
              </div>
              <h4
                id="genealogy-mother"
                className="font-semibold text-xs uppercase tracking-wider text-muted-foreground"
              >
                Mãe
              </h4>
            </header>
            <div className="space-y-4">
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
            </div>
          </section>
        </div>
      </CardContent>
    </Card>
  );
}
