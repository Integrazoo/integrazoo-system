'use client';

import { Card } from '@/components/ui/card';
import { InlineEditableField } from '@/components/ui/inline-editable-field';
import { SectionHead } from '@/components/ui/section-head';
import { SexBadge, StatusBadge } from './bovine_badges';
import { Bovine } from '@/lib/models/bovine';
import {
  Tag,
  User,
  VenusAndMars,
  Activity,
  Dna,
  Pencil,
  Info,
} from 'lucide-react';

interface BasicInfoBlockProps {
  initialData: Bovine;
  onSave: (data: Partial<Bovine>) => Promise<void>;
}

export default function BasicInfoBlock({
  initialData,
  onSave,
}: BasicInfoBlockProps) {
  const handleFieldSave =
    (field: keyof Bovine) => async (newValue: any) => {
      await onSave({ [field]: newValue || undefined });
    };

  return (
    <Card className="px-5 sm:px-6 py-5">
      <SectionHead icon={Info} title="Informações básicas" />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-6">
        <InlineEditableField
          label="Brinco"
          icon={<Tag className="h-3 w-3" />}
          value={initialData.earTag}
          onSave={handleFieldSave('earTag')}
          disabled
        />

        <InlineEditableField
          label="Nome"
          icon={<User className="h-3 w-3" />}
          value={initialData.name ?? ''}
          onSave={handleFieldSave('name')}
        />

        <InlineEditableField
          label="Sexo"
          icon={<VenusAndMars className="h-3 w-3" />}
          value={initialData.sex}
          onSave={handleFieldSave('sex')}
          type="select"
          options={[
            { value: 'macho', label: 'Macho' },
            { value: 'fêmea', label: 'Fêmea' },
          ]}
          formatDisplay={(v: string) =>
            v ? <SexBadge sex={v as Bovine['sex']} /> : null
          }
        />

        <InlineEditableField
          label="Status"
          icon={<Activity className="h-3 w-3" />}
          value={initialData.status}
          onSave={handleFieldSave('status')}
          type="select"
          options={[
            { value: 'ativo', label: 'Ativo' },
            { value: 'vendido', label: 'Vendido' },
            { value: 'morto', label: 'Morto' },
            { value: 'finalizado', label: 'Finalizado' },
          ]}
          formatDisplay={(v: string) =>
            v ? <StatusBadge status={v as Bovine['status']} /> : null
          }
        />

        <InlineEditableField
          label="Raça"
          icon={<Dna className="h-3 w-3" />}
          value={initialData.breed ?? ''}
          onSave={handleFieldSave('breed')}
        />

        <InlineEditableField
          label="Marca"
          icon={<Pencil className="h-3 w-3" />}
          value={initialData.mark ?? ''}
          onSave={handleFieldSave('mark')}
        />

        <InlineEditableField
          label="Observação"
          icon={<Info className="h-3 w-3" />}
          value={initialData.observation ?? ''}
          onSave={handleFieldSave('observation')}
          type="textarea"
          placeholder="Nenhuma observação registrada"
          className="col-span-full"
        />
      </div>
    </Card>
  );
}

