'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Card } from '@/components/ui/card';
import { InlineEditableField } from '@/components/ui/inline-editable-field';
import { EmptyState } from '@/components/ui/empty-state';
import { SexBadge } from '@/components/bovine/bovine_badges';
import { Bovine } from '@/lib/models/bovine';
import {
  Mars,
  Venus,
  Tag,
  User,
  Dna,
  GitBranch,
  ArrowUpRight,
  ChevronRight,
} from 'lucide-react';

interface GenealogyBlockProps {
  initialData: Bovine;
  onSave: (data: Partial<Bovine>) => Promise<void>;
}

type OffspringItem = {
  earTag: string;
  name: string | null;
  sex: Bovine['sex'];
  breed: string | null;
  status: string;
  relation: 'father' | 'mother';
};

type GenealogyData = {
  offspring: OffspringItem[];
  parents: {
    father: { earTag: string | null; exists: boolean };
    mother: { earTag: string | null; exists: boolean };
  };
};

export default function GenealogyBlock({ initialData, onSave }: GenealogyBlockProps) {
  const [data, setData] = useState<GenealogyData | null>(null);

  const handleFieldSave = (field: keyof Bovine) => async (newValue: any) => {
    await onSave({ [field]: newValue || undefined });
  };

  useEffect(() => {
    let active = true;
    const fetchGenealogy = async () => {
      try {
        const res = await fetch(
          `/api/bovinos/${encodeURIComponent(initialData.earTag)}/offspring`,
        );
        if (!res.ok) return;
        const json = (await res.json()) as GenealogyData;
        if (active) setData(json);
      } catch {
        /* non-critical */
      }
    };
    fetchGenealogy();
    return () => {
      active = false;
    };
  }, [initialData.earTag, initialData.fatherEarTag, initialData.motherEarTag]);

  const fatherLinkable =
    !!initialData.fatherEarTag && data?.parents.father.exists;
  const motherLinkable =
    !!initialData.motherEarTag && data?.parents.mother.exists;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* ── Father ───────────────────────────────────────────── */}
        <Card className="px-5 py-5">
          <div className="flex items-center justify-between gap-2.5 py-3 border-b border-[#f0f5f2] mb-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-[9px] bg-[#e0ecff] text-[#2563eb]">
                <Mars className="h-3.5 w-3.5" />
              </div>
              <span className="font-bold text-sm text-foreground">Pai</span>
            </div>
            {fatherLinkable && (
              <Link
                href={`/dashboard/bovino/${encodeURIComponent(initialData.fatherEarTag!)}`}
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
              >
                Ver animal
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>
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
        </Card>

        {/* ── Mother ───────────────────────────────────────────── */}
        <Card className="px-5 py-5">
          <div className="flex items-center justify-between gap-2.5 py-3 border-b border-[#f0f5f2] mb-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-[9px] bg-[#fce8f3] text-[#b5337a]">
                <Venus className="h-3.5 w-3.5" />
              </div>
              <span className="font-bold text-sm text-foreground">Mãe</span>
            </div>
            {motherLinkable && (
              <Link
                href={`/dashboard/bovino/${encodeURIComponent(initialData.motherEarTag!)}`}
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
              >
                Ver animal
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>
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
        </Card>
      </div>

      {/* ── Offspring / Progênie ─────────────────────────────────── */}
      <Card className="px-4 sm:px-5 py-5">
        <div className="flex items-center gap-2.5 py-3 border-b border-[#f0f5f2] mb-4">
          <div className="flex h-8 w-8 items-center justify-center rounded-[9px] bg-primary-light text-primary">
            <GitBranch className="h-3.5 w-3.5" />
          </div>
          <span className="font-bold text-sm text-foreground">Progênie</span>
          {data && data.offspring.length > 0 && (
            <span className="ml-1 inline-flex items-center justify-center rounded-full text-[10px] font-bold px-1.5 min-w-[18px] h-[18px] bg-border text-muted-foreground tabular-nums">
              {data.offspring.length}
            </span>
          )}
        </div>
        {!data || data.offspring.length === 0 ? (
          <EmptyState
            icon={GitBranch}
            title="Nenhum filho registrado"
            description={`Animais cujo pai ou mãe seja o brinco ${initialData.earTag} aparecerão aqui automaticamente.`}
          />
        ) : (
          <ul className="divide-y divide-border/60">
            {data.offspring.map((o) => (
              <li key={o.earTag}>
                <Link
                  href={`/dashboard/bovino/${encodeURIComponent(o.earTag)}`}
                  className="group flex items-center gap-3 rounded-lg px-2 py-2.5 transition-colors hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span className="font-semibold text-primary text-sm tabular-nums">
                    #{o.earTag}
                  </span>
                  <span className="flex-1 min-w-0 truncate text-sm font-medium">
                    {o.name || (
                      <span className="text-muted-foreground/50 italic font-normal">
                        Sem nome
                      </span>
                    )}
                  </span>
                  <span className="hidden sm:inline text-[11px] font-medium text-muted-foreground">
                    {o.relation === 'father' ? 'via pai' : 'via mãe'}
                  </span>
                  <SexBadge sex={o.sex} />
                  <ChevronRight className="h-4 w-4 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
