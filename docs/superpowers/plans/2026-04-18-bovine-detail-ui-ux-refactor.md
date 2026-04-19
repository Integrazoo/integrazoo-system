# Bovine Detail Page UI/UX Refactor Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Refactor the bovine detail page and all sub-components to use inline editing, responsive card lists, improved tabs with badge counts, and polished emerald theme with micro-interactions.

**Architecture:** Build two shared UI primitives (InlineEditableField, ResponsiveRecordList) and a utility module (bovine-calculations), then refactor each existing component to use them. The page component gets updated hero card, tabs with counts, and conditional metric layout.

**Tech Stack:** Next.js 16 · React 19 · TypeScript · Tailwind CSS v4 · Radix UI · date-fns · Recharts · Lucide Icons · Sonner (toasts)

---

### Task 1: Create bovine-calculations utility

**Files:**
- Create: `src/lib/utils/bovine-calculations.ts`

- [ ] **Step 1: Create the utility file**

```ts
import { differenceInDays, differenceInMonths } from 'date-fns';

export function computeAge(dob: Date | undefined | null): string {
  if (!dob) return 'Não informado';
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

export function computeGMD(weighings: { date: Date | string; weightKG: number | null }[]): string {
  if (weighings.length < 2) return 'N/A';
  const sorted = [...weighings].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
  );
  const first = sorted[0];
  const last = sorted[sorted.length - 1];
  const days = differenceInDays(new Date(last.date), new Date(first.date));
  if (days === 0) return 'N/A';
  const gmd = (Number(last.weightKG) - Number(first.weightKG)) / days;
  return `${gmd.toFixed(3)} kg/dia`;
}
```

- [ ] **Step 2: Verify the file builds**

Run: `npx tsc --noEmit --pretty 2>&1 | head -20`
Expected: No errors related to `bovine-calculations.ts`

- [ ] **Step 3: Commit**

```bash
git add src/lib/utils/bovine-calculations.ts
git commit -m "feat: extract computeAge and computeGMD into shared utility"
```

---

### Task 2: Create InlineEditableField component

**Files:**
- Create: `src/components/ui/inline-editable-field.tsx`

- [ ] **Step 1: Create the InlineEditableField component**

This component renders a field label + value in view mode. On click, it transforms into an inline input. Supports types: `text`, `number`, `select`, `date`, `textarea`. Auto-saves on blur/Enter, cancels on Escape.

```tsx
'use client';

import { useState, useRef, useEffect, ReactNode } from 'react';
import { Pencil, Loader2, Lock } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { Button } from '@/components/ui/button';
import { Calendar as CalendarIcon } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

export type InlineEditableFieldType = 'text' | 'number' | 'select' | 'date' | 'textarea';

export interface InlineEditableFieldProps {
  value: string | number | Date | null | undefined;
  onSave: (newValue: any) => Promise<void>;
  type?: InlineEditableFieldType;
  label: string;
  icon?: ReactNode;
  disabled?: boolean;
  options?: { value: string; label: string }[];
  formatDisplay?: (value: any) => ReactNode;
  placeholder?: string;
  className?: string;
}

export function InlineEditableField({
  value,
  onSave,
  type = 'text',
  label,
  icon,
  disabled = false,
  options,
  formatDisplay,
  placeholder = 'Não informado',
  className,
}: InlineEditableFieldProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState<any>(value);
  const [isSaving, setIsSaving] = useState(false);
  const inputRef = useRef<HTMLInputElement | HTMLTextAreaElement>(null);

  useEffect(() => {
    setEditValue(value);
  }, [value]);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      if (inputRef.current instanceof HTMLInputElement) {
        inputRef.current.select();
      }
    }
  }, [isEditing]);

  const handleSave = async () => {
    if (editValue === value) {
      setIsEditing(false);
      return;
    }
    setIsSaving(true);
    try {
      await onSave(editValue);
      setIsEditing(false);
    } catch {
      toast.error('Falha ao salvar. Tente novamente.');
      setEditValue(value);
      setIsEditing(false);
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    setEditValue(value);
    setIsEditing(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && type !== 'textarea') {
      e.preventDefault();
      handleSave();
    }
    if (e.key === 'Escape') {
      e.preventDefault();
      handleCancel();
    }
  };

  const displayValue = formatDisplay
    ? formatDisplay(value)
    : value instanceof Date
      ? format(value, "dd 'de' MMMM 'de' yyyy", { locale: ptBR })
      : (value ?? '');

  const isEmpty = value === null || value === undefined || value === '';

  // ── View mode ──────────────────────────────────────────────────────────
  if (!isEditing && !isSaving) {
    return (
      <div className={cn('group space-y-1', className)}>
        <p className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
          {icon}
          {label}
        </p>
        <div
          className={cn(
            'flex items-center gap-2 min-h-[28px] rounded-md px-1 -mx-1 transition-all duration-150',
            !disabled && 'cursor-pointer hover:bg-muted/60',
          )}
          onClick={() => !disabled && setIsEditing(true)}
          role={disabled ? undefined : 'button'}
          tabIndex={disabled ? undefined : 0}
          onKeyDown={(e) => {
            if (!disabled && (e.key === 'Enter' || e.key === ' ')) {
              e.preventDefault();
              setIsEditing(true);
            }
          }}
          aria-label={disabled ? undefined : `Editar ${label}`}
        >
          <span
            className={cn(
              'text-base font-semibold transition-colors',
              isEmpty && 'text-muted-foreground italic font-normal',
            )}
          >
            {isEmpty ? placeholder : displayValue}
          </span>
          {disabled ? (
            <Lock className="h-3.5 w-3.5 text-muted-foreground/50" />
          ) : (
            <Pencil className="h-3.5 w-3.5 text-muted-foreground/0 group-hover:text-muted-foreground/60 transition-opacity duration-150" />
          )}
        </div>
      </div>
    );
  }

  // ── Saving state ───────────────────────────────────────────────────────
  if (isSaving) {
    return (
      <div className={cn('space-y-1', className)}>
        <p className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
          {icon}
          {label}
        </p>
        <div className="flex items-center gap-2 min-h-[28px] px-1 -mx-1">
          <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
          <span className="text-sm text-muted-foreground">Salvando...</span>
        </div>
      </div>
    );
  }

  // ── Edit mode ──────────────────────────────────────────────────────────
  return (
    <div className={cn('space-y-1', className)}>
      <p className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
        {icon}
        {label}
      </p>

      {type === 'text' && (
        <Input
          ref={inputRef as React.RefObject<HTMLInputElement>}
          value={editValue ?? ''}
          onChange={(e) => setEditValue(e.target.value)}
          onBlur={handleSave}
          onKeyDown={handleKeyDown}
          className="h-8 transition-all duration-150"
        />
      )}

      {type === 'number' && (
        <Input
          ref={inputRef as React.RefObject<HTMLInputElement>}
          type="number"
          value={editValue ?? ''}
          onChange={(e) =>
            setEditValue(e.target.value === '' ? null : Number(e.target.value))
          }
          onBlur={handleSave}
          onKeyDown={handleKeyDown}
          className="h-8 transition-all duration-150"
        />
      )}

      {type === 'textarea' && (
        <Textarea
          ref={inputRef as React.RefObject<HTMLTextAreaElement>}
          value={editValue ?? ''}
          onChange={(e) => setEditValue(e.target.value)}
          onBlur={handleSave}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              e.preventDefault();
              handleCancel();
            }
          }}
          rows={3}
          className="transition-all duration-150"
        />
      )}

      {type === 'select' && options && (
        <Select
          value={editValue ?? ''}
          onValueChange={(v) => {
            setEditValue(v);
            // Auto-save on select
            setIsSaving(true);
            onSave(v)
              .then(() => setIsEditing(false))
              .catch(() => {
                toast.error('Falha ao salvar. Tente novamente.');
                setEditValue(value);
                setIsEditing(false);
              })
              .finally(() => setIsSaving(false));
          }}
        >
          <SelectTrigger
            className="h-8"
            onKeyDown={(e) => {
              if (e.key === 'Escape') handleCancel();
            }}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {options.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      {type === 'date' && (
        <Popover open onOpenChange={(open) => { if (!open) handleCancel(); }}>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              className={cn(
                'h-8 w-full justify-start text-left font-normal',
                !editValue && 'text-muted-foreground',
              )}
            >
              <CalendarIcon className="mr-2 h-4 w-4" />
              {editValue
                ? format(new Date(editValue), 'PPP', { locale: ptBR })
                : 'Escolha uma data'}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar
              mode="single"
              selected={editValue ? new Date(editValue) : undefined}
              onSelect={(d) => {
                if (d) {
                  setEditValue(d);
                  // Auto-save on date select
                  setIsSaving(true);
                  onSave(d)
                    .then(() => setIsEditing(false))
                    .catch(() => {
                      toast.error('Falha ao salvar. Tente novamente.');
                      setEditValue(value);
                      setIsEditing(false);
                    })
                    .finally(() => setIsSaving(false));
                }
              }}
              disabled={(date) =>
                date > new Date() || date < new Date('1900-01-01')
              }
              locale={ptBR}
            />
          </PopoverContent>
        </Popover>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Verify the file builds**

Run: `npx tsc --noEmit --pretty 2>&1 | head -20`
Expected: No errors related to `inline-editable-field.tsx`

- [ ] **Step 3: Commit**

```bash
git add src/components/ui/inline-editable-field.tsx
git commit -m "feat: add InlineEditableField component for inline editing UX"
```

---

### Task 3: Create ResponsiveRecordList component

**Files:**
- Create: `src/components/ui/responsive-record-list.tsx`

- [ ] **Step 1: Create the ResponsiveRecordList component**

Renders a table on `md+` screens and a card list on mobile. Accepts column config and data array.

```tsx
'use client';

import { ReactNode } from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { cn } from '@/lib/utils';

export interface RecordListColumn<T> {
  key: string;
  label: string;
  renderCell?: (item: T) => ReactNode;
  mobileVisible?: boolean;
  className?: string;
}

export interface ResponsiveRecordListProps<T> {
  columns: RecordListColumn<T>[];
  data: T[];
  keyExtractor: (item: T) => string;
  actions?: (item: T) => ReactNode;
  emptyState?: ReactNode;
}

export function ResponsiveRecordList<T extends Record<string, any>>({
  columns,
  data,
  keyExtractor,
  actions,
  emptyState,
}: ResponsiveRecordListProps<T>) {
  if (data.length === 0 && emptyState) {
    return <>{emptyState}</>;
  }

  const mobileColumns = columns.filter((c) => c.mobileVisible !== false);

  return (
    <>
      {/* Desktop table */}
      <div className="hidden md:block rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              {columns.map((col) => (
                <TableHead key={col.key} className={col.className}>
                  {col.label}
                </TableHead>
              ))}
              {actions && (
                <TableHead className="text-right w-[100px]">Ações</TableHead>
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.map((item) => (
              <TableRow key={keyExtractor(item)}>
                {columns.map((col) => (
                  <TableCell key={col.key} className={cn('text-sm', col.className)}>
                    {col.renderCell ? col.renderCell(item) : String(item[col.key] ?? '—')}
                  </TableCell>
                ))}
                {actions && (
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      {actions(item)}
                    </div>
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Mobile card list */}
      <div className="md:hidden space-y-3">
        {data.map((item) => (
          <div
            key={keyExtractor(item)}
            className="rounded-xl border bg-card p-4 shadow-sm space-y-2 transition-shadow duration-200 hover:shadow-md"
          >
            {mobileColumns.map((col) => (
              <div key={col.key} className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-muted-foreground">
                  {col.label}
                </span>
                <span className="text-sm font-medium text-right">
                  {col.renderCell ? col.renderCell(item) : String(item[col.key] ?? '—')}
                </span>
              </div>
            ))}
            {actions && (
              <div className="flex items-center justify-end gap-1 pt-1 border-t">
                {actions(item)}
              </div>
            )}
          </div>
        ))}
      </div>
    </>
  );
}
```

- [ ] **Step 2: Verify the file builds**

Run: `npx tsc --noEmit --pretty 2>&1 | head -20`
Expected: No errors related to `responsive-record-list.tsx`

- [ ] **Step 3: Commit**

```bash
git add src/components/ui/responsive-record-list.tsx
git commit -m "feat: add ResponsiveRecordList component for mobile-friendly tables"
```

---

### Task 4: Refactor BasicInfoBlock to inline editing

**Files:**
- Modify: `src/components/bovine/basic_info_block.tsx`

- [ ] **Step 1: Rewrite BasicInfoBlock using InlineEditableField**

Replace the entire file content with:

```tsx
'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { InlineEditableField } from '@/components/ui/inline-editable-field';
import { SexBadge, StatusBadge } from './bovine_badges';
import { Bovine } from '@/lib/models/bovine';
import { Tag, User, VenusAndMars, Activity, Dna, Pencil, Info } from 'lucide-react';

interface BasicInfoBlockProps {
  initialData: Bovine;
  onSave: (data: Partial<Bovine>) => Promise<void>;
}

export default function BasicInfoBlock({ initialData, onSave }: BasicInfoBlockProps) {
  const handleFieldSave = (field: keyof Bovine) => async (newValue: any) => {
    await onSave({ [field]: newValue || undefined });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Info className="h-5 w-5 text-primary" />
          Informações Básicas
        </CardTitle>
      </CardHeader>
      <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <InlineEditableField
          label="Brinco"
          icon={<Tag className="h-4 w-4" />}
          value={initialData.earTag}
          onSave={handleFieldSave('earTag')}
          disabled
        />

        <InlineEditableField
          label="Nome"
          icon={<User className="h-4 w-4" />}
          value={initialData.name ?? ''}
          onSave={handleFieldSave('name')}
        />

        <InlineEditableField
          label="Sexo"
          icon={<VenusAndMars className="h-4 w-4" />}
          value={initialData.sex}
          onSave={handleFieldSave('sex')}
          type="select"
          options={[
            { value: 'macho', label: 'Macho' },
            { value: 'fêmea', label: 'Fêmea' },
          ]}
          formatDisplay={(v: string) => v ? <SexBadge sex={v as Bovine['sex']} /> : null}
        />

        <InlineEditableField
          label="Status"
          icon={<Activity className="h-4 w-4" />}
          value={initialData.status}
          onSave={handleFieldSave('status')}
          type="select"
          options={[
            { value: 'ativo', label: 'Ativo' },
            { value: 'vendido', label: 'Vendido' },
            { value: 'morto', label: 'Morto' },
            { value: 'finalizado', label: 'Finalizado' },
          ]}
          formatDisplay={(v: string) => v ? <StatusBadge status={v as Bovine['status']} /> : null}
        />

        <InlineEditableField
          label="Raça"
          icon={<Dna className="h-4 w-4" />}
          value={initialData.breed ?? ''}
          onSave={handleFieldSave('breed')}
        />

        <InlineEditableField
          label="Marca"
          icon={<Pencil className="h-4 w-4" />}
          value={initialData.mark ?? ''}
          onSave={handleFieldSave('mark')}
        />

        <InlineEditableField
          label="Observação"
          icon={<Info className="h-4 w-4" />}
          value={initialData.observation ?? ''}
          onSave={handleFieldSave('observation')}
          type="textarea"
          className="col-span-full"
        />
      </CardContent>
    </Card>
  );
}
```

- [ ] **Step 2: Verify the file builds**

Run: `npx tsc --noEmit --pretty 2>&1 | head -20`
Expected: No errors related to `basic_info_block.tsx`

- [ ] **Step 3: Commit**

```bash
git add src/components/bovine/basic_info_block.tsx
git commit -m "refactor: BasicInfoBlock to use inline editing"
```

---

### Task 5: Refactor BirthInfoBlock to inline editing

**Files:**
- Modify: `src/components/bovine/birth_info_block.tsx`

- [ ] **Step 1: Rewrite BirthInfoBlock using InlineEditableField**

Replace the entire file content with:

```tsx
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

export default function BirthInfoBlock({ initialData, onSave }: BirthInfoBlockProps) {
  const age = useMemo(() => computeAge(initialData.dateOfBirth), [initialData.dateOfBirth]);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Baby className="h-5 w-5 text-primary" />
          Informações de Nascimento
        </CardTitle>
      </CardHeader>
      <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <InlineEditableField
          label="Data de Nascimento"
          icon={<CalendarIcon className="h-4 w-4" />}
          value={initialData.dateOfBirth ?? null}
          onSave={async (newValue) => {
            await onSave({ dateOfBirth: newValue });
          }}
          type="date"
          formatDisplay={(v: Date | null) => {
            if (!v) return null;
            return (
              <div>
                <span>{format(new Date(v), "dd 'de' MMMM 'de' yyyy", { locale: ptBR })}</span>
                {age !== 'Não informado' && (
                  <p className="text-sm text-emerald-600 font-medium mt-0.5">{age}</p>
                )}
              </div>
            );
          }}
        />

        <InlineEditableField
          label="Peso ao Nascer"
          icon={<Weight className="h-4 w-4" />}
          value={initialData.weightInBirthKG ?? null}
          onSave={async (newValue) => {
            await onSave({ weightInBirthKG: newValue ? Number(newValue) : undefined });
          }}
          type="number"
          formatDisplay={(v: number | null) => (v ? `${v} kg` : null)}
        />
      </CardContent>
    </Card>
  );
}
```

- [ ] **Step 2: Verify the file builds**

Run: `npx tsc --noEmit --pretty 2>&1 | head -20`
Expected: No errors related to `birth_info_block.tsx`

- [ ] **Step 3: Commit**

```bash
git add src/components/bovine/birth_info_block.tsx
git commit -m "refactor: BirthInfoBlock to use inline editing with shared age utility"
```

---

### Task 6: Refactor GenealogyBlock to inline editing

**Files:**
- Modify: `src/components/bovine/genealogy_info_block.tsx`

- [ ] **Step 1: Rewrite GenealogyBlock using InlineEditableField**

Replace the entire file content with:

```tsx
'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { InlineEditableField } from '@/components/ui/inline-editable-field';
import { Separator } from '@/components/ui/separator';
import { Bovine } from '@/lib/models/bovine';
import { GitBranch, Mars, Venus, Tag, User, Dna } from 'lucide-react';

interface GenealogyBlockProps {
  initialData: Bovine;
  onSave: (data: Partial<Bovine>) => Promise<void>;
}

export default function GenealogyBlock({ initialData, onSave }: GenealogyBlockProps) {
  const handleFieldSave = (field: keyof Bovine) => async (newValue: any) => {
    await onSave({ [field]: newValue || undefined });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <GitBranch className="h-5 w-5 text-primary" />
          Genealogia
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-0">
          {/* Father */}
          <div className="space-y-4 md:pr-6">
            <h4 className="flex items-center gap-2 font-semibold text-lg text-primary">
              <Mars className="h-5 w-5" /> Pai
            </h4>
            <div className="space-y-4">
              <InlineEditableField
                label="Brinco"
                icon={<Tag className="h-4 w-4" />}
                value={initialData.fatherEarTag ?? ''}
                onSave={handleFieldSave('fatherEarTag')}
              />
              <InlineEditableField
                label="Nome"
                icon={<User className="h-4 w-4" />}
                value={initialData.fatherName ?? ''}
                onSave={handleFieldSave('fatherName')}
              />
              <InlineEditableField
                label="Raça"
                icon={<Dna className="h-4 w-4" />}
                value={initialData.fatherBreed ?? ''}
                onSave={handleFieldSave('fatherBreed')}
              />
            </div>
          </div>

          {/* Separator */}
          <Separator orientation="vertical" className="hidden md:block absolute left-1/2 h-full" />
          <Separator className="md:hidden" />

          {/* Mother */}
          <div className="space-y-4 md:pl-6">
            <h4 className="flex items-center gap-2 font-semibold text-lg text-pink-500">
              <Venus className="h-5 w-5" /> Mãe
            </h4>
            <div className="space-y-4">
              <InlineEditableField
                label="Brinco"
                icon={<Tag className="h-4 w-4" />}
                value={initialData.motherEarTag ?? ''}
                onSave={handleFieldSave('motherEarTag')}
              />
              <InlineEditableField
                label="Nome"
                icon={<User className="h-4 w-4" />}
                value={initialData.motherName ?? ''}
                onSave={handleFieldSave('motherName')}
              />
              <InlineEditableField
                label="Raça"
                icon={<Dna className="h-4 w-4" />}
                value={initialData.motherBreed ?? ''}
                onSave={handleFieldSave('motherBreed')}
              />
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
```

- [ ] **Step 2: Verify the file builds**

Run: `npx tsc --noEmit --pretty 2>&1 | head -20`
Expected: No errors related to `genealogy_info_block.tsx`

- [ ] **Step 3: Commit**

```bash
git add src/components/bovine/genealogy_info_block.tsx
git commit -m "refactor: GenealogyBlock to use inline editing with separator layout"
```

---

### Task 7: Refactor WeighingHistoryBlock with ResponsiveRecordList and polished chart

**Files:**
- Modify: `src/components/bovine/weighing_info_block.tsx`

- [ ] **Step 1: Rewrite WeighingHistoryBlock**

Replace the entire file content with:

```tsx
'use client';

import { useState, useMemo, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import {
  Calendar as CalendarIcon,
  PlusCircle,
  BarChart3,
  LineChart as LineChartIcon,
  Save,
  XCircle,
  TrendingUp,
  Scale,
  Hash,
  Edit2,
  Trash2,
} from 'lucide-react';
import { format, differenceInDays } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { ResponsiveRecordList, RecordListColumn } from '@/components/ui/responsive-record-list';
import { Bovine } from '@/lib/models/bovine';
import { Weighing } from '@/lib/models/wheaning';
import { toast } from 'sonner';

type NewWeighingData = {
  date: Date | undefined;
  weightKG: number | '';
};

type WeighingHistoryBlockProps = {
  bovineData: Bovine;
  initialWeighingData: Weighing[] | null;
  onSave: (data: any) => Promise<void>;
};

export default function WeighingHistoryBlock({
  bovineData,
  initialWeighingData,
  onSave,
}: WeighingHistoryBlockProps) {
  const [weighings, setWeighings] = useState<Weighing[]>([]);
  const [newWeighingData, setNewWeighingData] = useState<NewWeighingData>({
    date: new Date(),
    weightKG: '',
  });
  const [error, setError] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    if (initialWeighingData) {
      const sortedData = [...initialWeighingData].sort(
        (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
      );
      setWeighings(sortedData);
    } else {
      setWeighings([]);
    }
  }, [initialWeighingData]);

  const handleSave = async () => {
    if (!newWeighingData.date || !newWeighingData.weightKG) {
      setError('A data e o peso são obrigatórios.');
      return;
    }

    const dataToSaveForApi = {
      date: newWeighingData.date,
      weightKG: Number(newWeighingData.weightKG),
      bovineEarTag: bovineData.earTag,
    };

    try {
      await onSave(dataToSaveForApi);
      const newWeighingForState: Weighing = {
        ...dataToSaveForApi,
        id: crypto.randomUUID(),
        date: dataToSaveForApi.date,
      };
      setWeighings((prev) =>
        [...prev, newWeighingForState].sort(
          (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
        ),
      );
      handleCancel();
      setDialogOpen(false);
    } catch (apiError) {
      console.error('Falha ao salvar a pesagem:', apiError);
      setError('Não foi possível salvar a pesagem. Tente novamente.');
    }
  };

  const handleDelete = async (weighingId: string) => {
    try {
      const res = await fetch(`/api/bovinos/pesagens?id=${weighingId}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Falha ao excluir');
      setWeighings((prev) => prev.filter((w) => w.id !== weighingId));
      toast.success('Pesagem excluída');
    } catch {
      toast.error('Erro ao excluir pesagem');
    }
  };

  const handleCancel = () => {
    setNewWeighingData({ date: new Date(), weightKG: '' });
    setError('');
  };

  const chartData = useMemo(
    () =>
      weighings.map((w) => ({
        date: format(new Date(w.date), 'dd/MM/yy'),
        'Peso (kg)': Number(w.weightKG),
      })),
    [weighings],
  );

  const displayWeighings = useMemo(() => {
    const reversed = [...weighings].reverse();
    return showAll ? reversed : reversed.slice(0, 10);
  }, [weighings, showAll]);

  const stats = useMemo(() => {
    if (weighings.length < 2) return null;
    const sorted = [...weighings].sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
    );
    const first = sorted[0];
    const last = sorted[sorted.length - 1];
    const days = differenceInDays(new Date(last.date), new Date(first.date));
    if (days === 0) return null;
    const gmd = (Number(last.weightKG) - Number(first.weightKG)) / days;
    const totalGain = Number(last.weightKG) - Number(first.weightKG);
    return { gmd: gmd.toFixed(3), totalGain, count: weighings.length };
  }, [weighings]);

  const columns: RecordListColumn<Weighing>[] = [
    {
      key: 'date',
      label: 'Data',
      mobileVisible: true,
      renderCell: (w) => format(new Date(w.date), "dd 'de' MMMM 'de' yyyy", { locale: ptBR }),
    },
    {
      key: 'weightKG',
      label: 'Peso',
      className: 'text-right',
      mobileVisible: true,
      renderCell: (w) => <span className="font-medium">{w.weightKG} kg</span>,
    },
  ];

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between">
        <div>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-primary" />
            Histórico de Pesagem
          </CardTitle>
        </div>

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button variant="default" size="sm">
              <PlusCircle className="h-4 w-4 mr-1.5" /> Adicionar
            </Button>
          </DialogTrigger>

          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Pesagem do bovino {bovineData.earTag}</DialogTitle>
              <DialogDescription>Insira a data e o peso do animal.</DialogDescription>
            </DialogHeader>

            {error && <p className="text-sm text-red-500">{error}</p>}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 py-4">
              <div className="space-y-2 md:col-span-2 w-full">
                <Label>Data da Pesagem</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className={cn(
                        'w-full justify-start text-left font-normal',
                        !newWeighingData.date && 'text-muted-foreground',
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {newWeighingData.date
                        ? format(newWeighingData.date, 'PPP', { locale: ptBR })
                        : 'Escolha uma data'}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0">
                    <Calendar
                      mode="single"
                      selected={newWeighingData.date}
                      onSelect={(date) =>
                        setNewWeighingData({ ...newWeighingData, date: date ?? undefined })
                      }
                      autoFocus
                      disabled={(date) => date > new Date() || date < new Date('1900-01-01')}
                      locale={ptBR}
                    />
                  </PopoverContent>
                </Popover>
              </div>
              <div className="space-y-2 md:col-span-1">
                <Label htmlFor="weightKG">Peso (kg)</Label>
                <Input
                  id="weightKG"
                  type="number"
                  placeholder="Ex: 120"
                  value={newWeighingData.weightKG}
                  onChange={(e) =>
                    setNewWeighingData({
                      ...newWeighingData,
                      weightKG: e.target.value === '' ? '' : Number(e.target.value),
                    })
                  }
                />
              </div>
            </div>

            <DialogFooter className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => { handleCancel(); setDialogOpen(false); }}>
                <XCircle className="h-4 w-4 mr-1" /> Cancelar
              </Button>
              <Button onClick={handleSave} className="bg-green-600 hover:bg-green-700">
                <Save className="h-4 w-4 mr-1" /> Salvar
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </CardHeader>

      <CardContent className="space-y-6">
        {stats && (
          <div className="grid grid-cols-3 gap-3 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/20 border p-4 transition-shadow duration-200 hover:shadow-sm">
            <div className="space-y-0.5">
              <p className="flex items-center gap-1 text-xs font-medium text-muted-foreground">
                <TrendingUp className="h-3.5 w-3.5" /> GMD
              </p>
              <p className="text-lg font-bold">
                {stats.gmd}{' '}
                <span className="text-sm font-normal text-muted-foreground">kg/dia</span>
              </p>
            </div>
            <div className="space-y-0.5">
              <p className="flex items-center gap-1 text-xs font-medium text-muted-foreground">
                <Scale className="h-3.5 w-3.5" /> Ganho Total
              </p>
              <p className="text-lg font-bold">
                {stats.totalGain > 0 ? '+' : ''}
                {stats.totalGain}{' '}
                <span className="text-sm font-normal text-muted-foreground">kg</span>
              </p>
            </div>
            <div className="space-y-0.5">
              <p className="flex items-center gap-1 text-xs font-medium text-muted-foreground">
                <Hash className="h-3.5 w-3.5" /> Pesagens
              </p>
              <p className="text-lg font-bold">{stats.count}</p>
            </div>
          </div>
        )}

        {weighings.length > 1 && (
          <div>
            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <LineChartIcon className="h-5 w-5 text-muted-foreground" />
              Evolução do Peso
            </h3>
            <div style={{ width: '100%', height: 300 }}>
              <ResponsiveContainer>
                <LineChart data={chartData} margin={{ top: 5, right: 30, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="date" />
                  <YAxis domain={['dataMin - 10', 'dataMax + 10']} />
                  <Tooltip
                    formatter={(value: number) => [`${value.toFixed(2)} kg`, 'Peso']}
                  />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="Peso (kg)"
                    stroke="#10b981"
                    strokeWidth={2.5}
                    activeDot={{ r: 6, strokeWidth: 2, fill: '#10b981' }}
                    dot={{ r: 3, fill: '#10b981' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {weighings.length === 0 && (
          <p className="text-sm text-muted-foreground text-center py-4">
            Nenhum registro de pesagem encontrado.
          </p>
        )}

        {weighings.length > 0 && (
          <div className="space-y-3">
            <h3 className="text-lg font-semibold">Registros</h3>
            <ResponsiveRecordList
              columns={columns}
              data={displayWeighings}
              keyExtractor={(w) => w.id ?? crypto.randomUUID()}
              actions={(w) => (
                <>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-destructive hover:text-destructive"
                        aria-label="Excluir pesagem"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Excluir pesagem?</AlertDialogTitle>
                        <AlertDialogDescription>
                          Esta ação não pode ser desfeita.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction
                          className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                          onClick={() => w.id && handleDelete(w.id)}
                        >
                          Excluir
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </>
              )}
            />
            {weighings.length > 10 && !showAll && (
              <Button
                variant="ghost"
                size="sm"
                className="w-full text-muted-foreground"
                onClick={() => setShowAll(true)}
              >
                Ver todos ({weighings.length} registros)
              </Button>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
```

- [ ] **Step 2: Verify the file builds**

Run: `npx tsc --noEmit --pretty 2>&1 | head -20`
Expected: No errors related to `weighing_info_block.tsx`

- [ ] **Step 3: Commit**

```bash
git add src/components/bovine/weighing_info_block.tsx
git commit -m "refactor: WeighingHistoryBlock with ResponsiveRecordList, polished chart, and delete support"
```

---

### Task 8: Refactor HealthEventsBlock with ResponsiveRecordList and polished empty state

**Files:**
- Modify: `src/components/health/health-events-block.tsx`

- [ ] **Step 1: Update the events list rendering**

In `src/components/health/health-events-block.tsx`, replace the table section (the `<div className="overflow-x-auto">` block inside CardContent, lines 265-329) with the ResponsiveRecordList. Also update the empty state and add the import.

Add import at the top of the file (after the existing imports):

```tsx
import { ResponsiveRecordList, RecordListColumn } from '@/components/ui/responsive-record-list';
```

Replace the CardContent section (lines 251-330) — the content between `<CardContent>` and `</CardContent>` — with:

```tsx
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : events.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-12 text-center">
              <div className="rounded-full bg-muted/50 p-4">
                <ShieldCheck className="h-8 w-8 text-muted-foreground/40" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-medium text-muted-foreground">Nenhum evento sanitário registrado</p>
                <p className="text-xs text-muted-foreground/70">Registre vacinas, vermifugações, tratamentos e consultas.</p>
              </div>
              <Button variant="outline" size="sm" onClick={openAdd} className="mt-1">
                <Plus className="h-3.5 w-3.5 mr-1.5" /> Registrar primeiro evento
              </Button>
            </div>
          ) : (
            <ResponsiveRecordList
              columns={[
                {
                  key: 'date',
                  label: 'Data',
                  mobileVisible: true,
                  renderCell: (ev: HealthEvent) => (
                    <span className="whitespace-nowrap">
                      {format(new Date(ev.date), 'dd/MM/yyyy', { locale: ptBR })}
                    </span>
                  ),
                },
                {
                  key: 'eventType',
                  label: 'Tipo',
                  mobileVisible: true,
                  renderCell: (ev: HealthEvent) => <EventTypeBadge type={ev.eventType} />,
                },
                {
                  key: 'productName',
                  label: 'Produto',
                  mobileVisible: true,
                  renderCell: (ev: HealthEvent) => <>{ev.productName ?? '—'}</>,
                },
                {
                  key: 'dose',
                  label: 'Dose',
                  mobileVisible: false,
                  renderCell: (ev: HealthEvent) => <>{ev.dose ?? '—'}</>,
                },
                {
                  key: 'nextDueDate',
                  label: 'Próxima dose',
                  mobileVisible: false,
                  renderCell: (ev: HealthEvent) => (
                    <span className="whitespace-nowrap">
                      {ev.nextDueDate
                        ? format(new Date(ev.nextDueDate), 'dd/MM/yyyy', { locale: ptBR })
                        : '—'}
                    </span>
                  ),
                },
              ] as RecordListColumn<HealthEvent>[]}
              data={events}
              keyExtractor={(ev) => ev.id ?? crypto.randomUUID()}
              actions={(ev) => (
                <>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => openEdit(ev)}
                    aria-label="Editar evento"
                  >
                    <Edit2 className="h-4 w-4" />
                  </Button>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-destructive hover:text-destructive"
                        aria-label="Excluir evento"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Excluir evento sanitário?</AlertDialogTitle>
                        <AlertDialogDescription>
                          Esta ação não pode ser desfeita.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction
                          className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                          onClick={() => ev.id && handleDelete(ev.id)}
                        >
                          Excluir
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </>
              )}
            />
          )}
        </CardContent>
```

- [ ] **Step 2: Update dialog form spacing**

In the same file, change the form grid `gap-4` to `gap-4` (already consistent) and ensure all grid-cols-2 rows use `gap-4` consistently. Find `<div className="grid gap-4 py-4">` and verify spacing is uniform.

- [ ] **Step 3: Verify the file builds**

Run: `npx tsc --noEmit --pretty 2>&1 | head -20`
Expected: No errors related to `health-events-block.tsx`

- [ ] **Step 4: Commit**

```bash
git add src/components/health/health-events-block.tsx
git commit -m "refactor: HealthEventsBlock with ResponsiveRecordList and polished empty state"
```

---

### Task 9: Refactor TimelineBlock with visual polish

**Files:**
- Modify: `src/components/bovine/timeline-block.tsx`

- [ ] **Step 1: Update TimelineRow dot sizing and card hover**

In `src/components/bovine/timeline-block.tsx`, update the `TimelineRow` component.

Replace the dot div (the `<div className={`flex items-center justify-center w-8 h-8...` line, line 123):

```tsx
        <div className={`flex items-center justify-center w-6 h-6 rounded-full shadow-sm ring-4 ring-background ${cfg.dotColor}`}>
          <Icon className="h-3 w-3 text-white" />
        </div>
```

Replace the content card div (line 131, the `<div className="rounded-xl border bg-card shadow-sm p-3.5">` line):

```tsx
        <div className="rounded-xl border bg-card shadow-sm p-3.5 transition-shadow duration-200 hover:shadow-md">
```

- [ ] **Step 2: Update connector line color**

Replace the connector line (line 126, `<div className="w-0.5 flex-1 mt-1 bg-border min-h-6" />`):

```tsx
        {!isLast && <div className="w-0.5 flex-1 mt-1 bg-muted-foreground/20 min-h-6" />}
```

- [ ] **Step 3: Update YearDivider to use Badge pill**

Replace the entire `YearDivider` function (lines 154-166) with:

```tsx
function YearDivider({ year }: { year: number }) {
  return (
    <div className="flex items-center gap-3 my-3">
      <div className="w-24 shrink-0" />
      <Badge variant="outline" className="bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-900 dark:text-emerald-200 dark:border-emerald-800 text-xs font-bold tracking-widest uppercase px-3 py-0.5">
        {year}
      </Badge>
    </div>
  );
}
```

- [ ] **Step 4: Update MetadataChips styling**

Replace the chip `className` (line 93, the `<span key={c.label} className="inline-flex...` line) with:

```tsx
          <span
            key={c.label}
            className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-0.5 text-xs text-muted-foreground"
          >
```

- [ ] **Step 5: Update loading skeleton to match timeline layout**

Replace the loading skeleton section (lines 191-200) with:

```tsx
      <div className="space-y-6 py-2">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="flex gap-4">
            <div className="w-24 shrink-0 flex flex-col items-end gap-1 pt-1">
              <Skeleton className="h-4 w-12 rounded" />
              <Skeleton className="h-3 w-8 rounded" />
            </div>
            <Skeleton className="h-6 w-6 rounded-full shrink-0" />
            <Skeleton className="h-16 flex-1 rounded-xl" />
          </div>
        ))}
      </div>
```

- [ ] **Step 6: Verify the file builds**

Run: `npx tsc --noEmit --pretty 2>&1 | head -20`
Expected: No errors related to `timeline-block.tsx`

- [ ] **Step 7: Commit**

```bash
git add src/components/bovine/timeline-block.tsx
git commit -m "refactor: TimelineBlock with smaller dots, badge year dividers, and card hover effects"
```

---

### Task 10: Refactor main page with improved hero, tabs, and metrics

**Files:**
- Modify: `src/app/dashboard/bovino/[earTag]/page.tsx`

- [ ] **Step 1: Rewrite the main page**

Replace the entire file content with the following. Key changes:
- Uses `computeAge` and `computeGMD` from `bovine-calculations` utility
- Hero card with softened gradient, inline-editable name, dropdown menu for PDF/delete
- Tabs with badge counts and improved mobile scrolling
- Conditional 3/4 metric grid based on sex
- Tab content fade-in animations
- Improved skeleton

```tsx
'use client';

import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState, useMemo, ReactNode } from 'react';
import { toast } from 'sonner';

import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { InlineEditableField } from '@/components/ui/inline-editable-field';

import BasicInfoBlock from '@/components/bovine/basic_info_block';
import BirthInfoBlock from '@/components/bovine/birth_info_block';
import GenealogyBlock from '@/components/bovine/genealogy_info_block';
import WeighingHistoryBlock from '@/components/bovine/weighing_info_block';
import { SexBadge, StatusBadge } from '@/components/bovine/bovine_badges';
import { DeleteBovineAlert } from '@/components/bovine/delete-bovine-alert';
import {
  paginatedWeighingResponseSchema,
  Weighing,
  weighingZodSchema,
} from '@/lib/models/wheaning';
import { Bovine, bovineZodSchema } from '@/lib/models/bovine';
import { computeAge, computeGMD } from '@/lib/utils/bovine-calculations';

import {
  CalendarDays,
  Weight,
  TrendingUp,
  Tag,
  Info,
  GitBranch,
  BarChart3,
  Heart,
  ShieldCheck,
  Clock,
  MoreVertical,
  FileDown,
  Trash2,
} from 'lucide-react';
import HealthEventsBlock from '@/components/health/health-events-block';
import TimelineBlock from '@/components/bovine/timeline-block';
import { ExportPDFButton } from '@/components/bovine/export-pdf-button';

// ─── Page Component ───────────────────────────────────────────────────────────

export default function BovineDetailPage() {
  const params = useParams();
  const router = useRouter();
  const earTag = params.earTag as string;

  const [bovine, setBovine] = useState<Bovine | null>(null);
  const [weighings, setWeighings] = useState<Weighing[] | null>(null);
  const [reproStats, setReproStats] = useState<any>(null);
  const [healthEventCount, setHealthEventCount] = useState<number>(0);
  const [timelineEventCount, setTimelineEventCount] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (!earTag) return;
    const fetchData = async () => {
      setLoading(true);
      setError(null);
      try {
        const [bovineRes, weighingRes] = await Promise.all([
          fetch(`/api/bovinos/${earTag}`),
          fetch(`/api/bovinos/pesagens?earTag=${earTag}`),
        ]);
        if (!bovineRes.ok) throw new Error('Falha ao buscar dados do bovino.');
        if (!weighingRes.ok) throw new Error('Falha ao buscar pesagens do bovino.');

        const parsedBovine = bovineZodSchema.parse(await bovineRes.json());
        const parsedWeighingResponse = paginatedWeighingResponseSchema.parse(
          await weighingRes.json(),
        );
        setBovine(parsedBovine);
        setWeighings(parsedWeighingResponse.data);

        // Non-critical fetches
        try {
          const reproRes = await fetch(
            `/api/bovinos/reproductive-event/stats?earTag=${encodeURIComponent(earTag)}`,
          );
          if (reproRes.ok) setReproStats(await reproRes.json());
        } catch {
          /* non-critical */
        }

        try {
          const healthRes = await fetch(
            `/api/bovinos/saude?earTag=${encodeURIComponent(earTag)}&limit=1`,
          );
          if (healthRes.ok) {
            const healthJson = await healthRes.json();
            setHealthEventCount(healthJson.pagination?.totalItems ?? healthJson.data?.length ?? 0);
          }
        } catch {
          /* non-critical */
        }

        try {
          const timelineRes = await fetch(
            `/api/bovinos/timeline?earTag=${encodeURIComponent(earTag)}`,
          );
          if (timelineRes.ok) {
            const timelineJson = await timelineRes.json();
            setTimelineEventCount(timelineJson.data?.length ?? 0);
          }
        } catch {
          /* non-critical */
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Ocorreu um erro desconhecido.');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [earTag]);

  const age = useMemo(() => computeAge(bovine?.dateOfBirth), [bovine?.dateOfBirth]);
  const gmd = useMemo(() => computeGMD(weighings ?? []), [weighings]);

  const currentWeight = useMemo(() => {
    if (!weighings || weighings.length === 0) return null;
    const sorted = [...weighings].sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
    );
    return Number(sorted[0].weightKG);
  }, [weighings]);

  const handleUpdateBovine = async (updatedData: Partial<Bovine>) => {
    if (!bovine) return;
    const res = await fetch(`/api/bovinos/${bovine.earTag}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updatedData),
    });
    if (!res.ok) {
      toast.error('Falha ao atualizar dados do bovino.');
      throw new Error('Falha ao atualizar dados do bovino.');
    }
    setBovine(bovineZodSchema.parse(await res.json()));
    toast.success('Dados atualizados com sucesso!');
  };

  const handleCreateWeighing = async (
    weighingData: Exclude<
      Weighing,
      'id' | 'createdAt' | 'updatedAt' | 'bovineEarTag' | 'bovineUserId'
    >,
  ) => {
    if (!bovine) return;
    const res = await fetch(`/api/bovinos/pesagens`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...weighingData, bovineEarTag: bovine.earTag }),
    });
    if (!res.ok) {
      const errData = await res.json();
      toast.error(errData.error || 'Falha ao criar pesagem.');
      throw new Error(errData.error || 'Falha ao criar pesagem.');
    }
    const newWeighing = weighingZodSchema.parse(await res.json());
    setWeighings((prev) => (prev ? [newWeighing, ...prev] : [newWeighing]));
    toast.success('Pesagem registrada com sucesso!');
  };

  const handleDeleteBovine = async () => {
    if (!bovine) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/bovinos/${bovine.earTag}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Falha ao excluir bovino.');
      toast.success('Bovino excluído com sucesso!');
      router.push('/dashboard/rebanho');
    } catch {
      toast.error('Falha ao excluir bovino.');
    } finally {
      setIsDeleting(false);
      setDeleteOpen(false);
    }
  };

  if (loading) return <BovineDetailSkeleton />;

  if (error)
    return (
      <div className="container mx-auto px-4 py-8 max-w-5xl">
        <Card className="border-destructive bg-destructive/5">
          <CardContent className="p-6 text-destructive font-medium">{error}</CardContent>
        </Card>
      </div>
    );

  if (!bovine)
    return (
      <div className="container mx-auto px-4 py-8 text-muted-foreground">
        Bovino não encontrado.
      </div>
    );

  const isFemale = bovine.sex === 'fêmea';

  return (
    <div className="container mx-auto px-4 py-6 md:px-6 lg:px-8 mb-28 max-w-5xl">
      {/* ── Hero Card ─────────────────────────────────────────────────── */}
      <Card className="mb-8 overflow-hidden border-0 bg-gradient-to-br from-emerald-50/80 to-white dark:from-emerald-950/20 dark:to-background shadow-md">
        <CardContent className="p-6">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
            <div className="flex-1 min-w-0">
              <InlineEditableField
                label=""
                value={bovine.name || ''}
                onSave={async (newName) => {
                  await handleUpdateBovine({ name: newName || undefined });
                }}
                formatDisplay={(v: string) => (
                  <h1 className="text-3xl font-bold tracking-tight">
                    {v || `Bovino ${bovine.earTag}`}
                  </h1>
                )}
                placeholder={`Bovino ${bovine.earTag}`}
              />
              <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                <Tag className="h-3.5 w-3.5" />
                <span className="font-mono font-medium tracking-wide">{bovine.earTag}</span>
                <Separator orientation="vertical" className="h-4" />
                <SexBadge sex={bovine.sex} />
                <StatusBadge status={bovine.status} />
              </div>
            </div>
            <div className="flex flex-row h-full gap-2 justify-center items-center">
              {bovine.breed && (
                <Badge variant="secondary" className="text-sm transition-colors">
                  {bovine.breed}
                </Badge>
              )}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="icon" className="h-9 w-9" aria-label="Mais opções">
                    <MoreVertical className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem asChild>
                    <ExportPDFButton
                      bovine={bovine}
                      weighings={weighings ?? []}
                      reproStats={reproStats}
                    />
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    className="text-destructive focus:text-destructive"
                    onClick={() => setDeleteOpen(true)}
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    Excluir bovino
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>

          {/* ── Metric Strip ──────────────────────────────────────── */}
          <div
            className={`mt-6 grid gap-4 ${
              isFemale ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-3'
            }`}
          >
            <MetricCard
              icon={<CalendarDays className="h-4 w-4 text-emerald-600" />}
              label="Idade"
              value={age}
            />
            <MetricCard
              icon={<Weight className="h-4 w-4 text-emerald-600" />}
              label="Peso Atual"
              value={currentWeight ? `${currentWeight} kg` : 'N/A'}
            />
            <MetricCard
              icon={<TrendingUp className="h-4 w-4 text-emerald-600" />}
              label="GMD"
              value={gmd}
            />
            {isFemale && (
              <MetricCard
                icon={<Heart className="h-4 w-4 text-emerald-600" />}
                label="Taxa de Prenhez"
                value={
                  reproStats?.pregnancyRate != null
                    ? `${reproStats.pregnancyRate}%`
                    : 'N/A'
                }
              />
            )}
          </div>
        </CardContent>
      </Card>

      {/* ── Tabbed Sections ───────────────────────────────────────────── */}
      <Tabs defaultValue="identificacao" className="space-y-6">
        <TabsList className="flex w-full overflow-x-auto !h-full pb-1">
          <TabsTrigger
            value="identificacao"
            className="flex items-center gap-1.5 py-2.5 text-sm whitespace-nowrap"
          >
            <Info className="h-3.5 w-3.5 hidden sm:inline" />
            Identificação
          </TabsTrigger>
          <TabsTrigger
            value="pesagens"
            className="flex items-center gap-1.5 py-2.5 text-sm whitespace-nowrap"
          >
            <BarChart3 className="h-3.5 w-3.5 hidden sm:inline" />
            Pesagens
            {weighings && weighings.length > 0 && (
              <Badge variant="secondary" className="ml-1 h-5 px-1.5 text-[10px] font-bold">
                {weighings.length}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger
            value="genealogia"
            className="flex items-center gap-1.5 py-2.5 text-sm whitespace-nowrap"
          >
            <GitBranch className="h-3.5 w-3.5 hidden sm:inline" />
            Genealogia
          </TabsTrigger>
          <TabsTrigger
            value="sanidade"
            className="flex items-center gap-1.5 py-2.5 text-sm whitespace-nowrap"
          >
            <ShieldCheck className="h-3.5 w-3.5 hidden sm:inline" />
            Sanidade
            {healthEventCount > 0 && (
              <Badge variant="secondary" className="ml-1 h-5 px-1.5 text-[10px] font-bold">
                {healthEventCount}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger
            value="timeline"
            className="flex items-center gap-1.5 py-2.5 text-sm whitespace-nowrap"
          >
            <Clock className="h-3.5 w-3.5 hidden sm:inline" />
            Histórico
            {timelineEventCount > 0 && (
              <Badge variant="secondary" className="ml-1 h-5 px-1.5 text-[10px] font-bold">
                {timelineEventCount}
              </Badge>
            )}
          </TabsTrigger>
          {isFemale && (
            <TabsTrigger
              value="reproducao"
              className="flex items-center gap-1.5 py-2.5 text-sm whitespace-nowrap"
            >
              <Heart className="h-3.5 w-3.5 hidden sm:inline" />
              Reprodução
            </TabsTrigger>
          )}
        </TabsList>

        <TabsContent value="identificacao" className="space-y-6 mt-0 animate-in fade-in-0 duration-200">
          <BasicInfoBlock initialData={bovine} onSave={handleUpdateBovine} />
          <BirthInfoBlock initialData={bovine} onSave={handleUpdateBovine} />
        </TabsContent>

        <TabsContent value="pesagens" className="mt-0 animate-in fade-in-0 duration-200">
          <WeighingHistoryBlock
            bovineData={bovine}
            initialWeighingData={weighings}
            onSave={handleCreateWeighing}
          />
        </TabsContent>

        <TabsContent value="genealogia" className="mt-0 animate-in fade-in-0 duration-200">
          <GenealogyBlock initialData={bovine} onSave={handleUpdateBovine} />
        </TabsContent>

        <TabsContent value="sanidade" className="mt-0 animate-in fade-in-0 duration-200">
          <HealthEventsBlock bovineEarTag={earTag} />
        </TabsContent>

        <TabsContent value="timeline" className="mt-0 animate-in fade-in-0 duration-200">
          <TimelineBlock bovineEarTag={earTag} />
        </TabsContent>

        {isFemale && (
          <TabsContent value="reproducao" className="mt-0 animate-in fade-in-0 duration-200">
            <ReproStatsCard reproStats={reproStats} />
          </TabsContent>
        )}
      </Tabs>

      <DeleteBovineAlert
        isOpen={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDeleteBovine}
        isDeleting={isDeleting}
        earTag={bovine.earTag}
      />
    </div>
  );
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function MetricCard({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-xl bg-white dark:bg-card border p-4 shadow-sm space-y-1 transition-all duration-200 hover:shadow-md hover:scale-[1.02]">
      <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
        {icon}
        {label}
      </div>
      <div className="text-xl font-bold tracking-tight truncate animate-in fade-in duration-300">
        {value}
      </div>
    </div>
  );
}

function ReproStatsCard({ reproStats }: { reproStats: any }) {
  const avgIEP = reproStats?.intervalsDays?.length
    ? Math.round(
        reproStats.intervalsDays.reduce((a: number, b: number) => a + b, 0) /
          reproStats.intervalsDays.length,
      )
    : null;
  return (
    <Card>
      <CardContent className="p-6 grid gap-6 md:grid-cols-3">
        <div className="space-y-1">
          <p className="text-sm font-medium text-muted-foreground flex items-center gap-2">
            <Heart className="h-4 w-4" /> Taxa de Prenhez
          </p>
          <p className="text-3xl font-bold">
            {reproStats?.pregnancyRate != null ? `${reproStats.pregnancyRate}%` : 'N/A'}
          </p>
        </div>
        <div className="space-y-1">
          <p className="text-sm font-medium text-muted-foreground">IEP (média)</p>
          <p className="text-3xl font-bold">{avgIEP != null ? `${avgIEP} dias` : 'N/A'}</p>
        </div>
        <div className="space-y-1">
          <p className="text-sm font-medium text-muted-foreground">IPP</p>
          <p className="text-3xl font-bold">
            {reproStats?.ippDays ? `${Math.round(reproStats.ippDays / 30)} meses` : 'N/A'}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

function BovineDetailSkeleton() {
  return (
    <div className="container mx-auto px-4 py-6 md:px-6 lg:px-8 max-w-5xl">
      <Card className="mb-8 border-0 shadow-md">
        <CardContent className="p-6">
          <Skeleton className="h-9 w-2/3 mb-2" />
          <Skeleton className="h-5 w-1/3 mb-6" />
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="rounded-xl border p-4 space-y-2">
                <Skeleton className="h-3 w-16" />
                <Skeleton className="h-7 w-20" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
      <Skeleton className="h-10 w-full mb-6 rounded-lg" />
      <div className="space-y-4">
        <Card>
          <CardContent className="p-6 grid grid-cols-3 gap-4">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Verify the file builds**

Run: `npx tsc --noEmit --pretty 2>&1 | head -20`
Expected: No errors related to `page.tsx`

- [ ] **Step 3: Commit**

```bash
git add src/app/dashboard/bovino/[earTag]/page.tsx
git commit -m "refactor: bovine detail page with improved hero, tabs with counts, and conditional metrics"
```

---

### Task 11: Build verification and visual smoke test

**Files:**
- No file changes

- [ ] **Step 1: Run TypeScript type check**

Run: `npx tsc --noEmit --pretty`
Expected: No type errors

- [ ] **Step 2: Run production build**

Run: `npm run build 2>&1 | tail -30`
Expected: Build succeeds with no errors

- [ ] **Step 3: Commit any remaining fixes**

If any build errors were found and fixed:

```bash
git add -A
git commit -m "fix: resolve build errors from UI/UX refactor"
```
