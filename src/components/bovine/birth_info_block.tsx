'use client';

import { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { InlineEditableField } from '@/components/ui/inline-editable-field';
import { Bovine } from '@/lib/models/bovine';
import { Baby, Calendar as CalendarIcon, Weight } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { computeAge } from '@/lib/utils/bovine-calculations';

interface BirthInfoBlockProps {
  initialData: Bovine;
  onSave: (data: Partial<Bovine>) => Promise<void>;
}

export default function BirthInfoBlock({
  initialData,
  onSave,
}: BirthInfoBlockProps) {
  const age = useMemo(
    () => computeAge(initialData.dateOfBirth),
    [initialData.dateOfBirth],
  );

  return (
    <Card className="overflow-hidden">
      <CardHeader className="bg-muted/30 border-b py-4">
        <CardTitle className="flex items-center gap-2 text-base">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Baby className="h-4 w-4" />
          </div>
          Informações de Nascimento
        </CardTitle>
      </CardHeader>
      <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6 pt-6">
        <InlineEditableField
          label="Data de Nascimento"
          icon={<CalendarIcon className="h-3 w-3" />}
          value={initialData.dateOfBirth ?? null}
          onSave={async (newValue) => {
            await onSave({ dateOfBirth: newValue });
          }}
          type="date"
          formatDisplay={(v: Date | null) => {
            if (!v) return null;
            return (
              <div className="flex flex-col">
                <span>
                  {format(new Date(v), "dd 'de' MMMM 'de' yyyy", {
                    locale: ptBR,
                  })}
                </span>
                {age !== 'Não informado' && (
                  <span className="text-xs font-semibold text-primary mt-0.5">
                    {age}
                  </span>
                )}
              </div>
            );
          }}
        />

        <InlineEditableField
          label="Peso ao Nascer"
          icon={<Weight className="h-3 w-3" />}
          value={initialData.weightInBirthKG ?? null}
          onSave={async (newValue) => {
            await onSave({
              weightInBirthKG: newValue ? Number(newValue) : undefined,
            });
          }}
          type="number"
          formatDisplay={(v: number | null) =>
            v ? (
              <span>
                {v}
                <span className="text-sm font-normal text-muted-foreground ml-1">
                  kg
                </span>
              </span>
            ) : null
          }
        />
      </CardContent>
    </Card>
  );
}
